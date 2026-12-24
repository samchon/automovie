import { vclose } from "@automovie/config";
import { AutoMovieGeometryRigidTransform as R } from "@automovie/geometry";
import type {
  IAutoMovieConstructionDiagnostic,
  IAutoMovieHumanSharedSkeleton,
  IAutoMovieMesh,
  IAutoMovieMeshSkin,
  IAutoMovieModelProducts,
  IAutoMovieRigidTransform,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { createRegisteredHumanSurvey } from "../test/people/createRegisteredHumanSurvey";
import { attachPreparedMeshBuffers } from "./archive/attachPreparedMeshBuffers";
import { readPreparedMeshBuffers } from "./archive/readPreparedMeshBuffers";
import { registeredBodyMesh } from "./registeredBodyMesh";
import { registeredHumanSkinRig } from "./registeredHumanSkinRig";
import { registeredSkinJoints } from "./registeredSkinJoints";
import { registeredSkinMesh } from "./registeredSkinMesh";
import { registeredToePalette } from "./registeredToePalette";

test("a rotated T station carries the same point through a limb and its twist helper", (): void => {
  const rest: IAutoMovieTransform = {
    translation: { x: 7, y: 8, z: 9 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
    scale: { x: 1, y: 1, z: 1 },
  };
  const native: IAutoMovieHumanSharedSkeleton.IStation = {
    id: "leftUpperArm", joints: ["leftUpperArm"], helpers: [],
    position: { x: 1, y: 2, z: 3 }, transverse: { x: 1, y: 0, z: 0 }, tangent: { x: 0, y: 1, z: 0 },
  };
  const line: IAutoMovieHumanSharedSkeleton.ILine = {
    id: "arm", side: "left", region: "arm", stations: [native],
  };
  const skeleton: IAutoMovieHumanSharedSkeleton = {
    helpers: [],
    centerlines: [{ ...line, stations: [{
      ...native, position: rest.translation,
      transverse: { x: 0, y: 1, z: 0 }, tangent: { x: -1, y: 0, z: 0 },
    }] }],
    bones: [{
      bone: "leftUpperArm", parent: null, length: 1, rest,
      anatomicalToRest: {
        ...rest, translation: { x: 0, y: 0, z: 0 },
        rotation: { x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 },
      },
    }],
  };
  const rig: ReturnType<typeof registeredHumanSkinRig> = registeredHumanSkinRig(skeleton, [line], "arm");
  const origin: IAutoMovieVector3 = { x: 3, y: 2, z: -1 };
  assert.deepEqual(rig.skeleton.bones[0]!.rest.translation, origin);
  const entries: IAutoMovieModelProducts.IBindJoint[] = registeredSkinJoints(rig, {
    restBones: [{
      bone: "leftUpperArm", worldPosition: origin,
      localRotation: rest.rotation, worldRotation: rest.rotation,
    }],
    skeleton: { ...rig.skeleton, helpers: [{
      bone: "leftUpperArmTwist1", parent: "leftUpperArm",
      rest: { ...rest, translation: { x: 0.5, y: 0, z: 0 } },
      constraint: { flexion: null, abduction: null, twist: null },
    }] },
  }, ["leftUpperArm", "leftUpperArmTwist1"]);
  const point: IAutoMovieVector3 = { x: 3.5, y: 2.25, z: -1.125 };
  // The native -Z, +Y and +X directions become +Y, -X and +Z in T.
  const forward: IAutoMovieRigidTransform = {
    position: origin, rotation: { x: -0.5, y: 0.5, z: -0.5, w: 0.5 },
  };
  const arm: IAutoMovieVector3 = R.preparePoint(entries[0]!.inverseBind)(point);
  const helper: IAutoMovieVector3 = R.preparePoint(entries[1]!.inverseBind)(point);
  // Double precision quaternion round trips on metre-scale coordinates.
  assert.ok(vclose(R.preparePoint(forward)(arm), point, 1e-12));
  const target: IAutoMovieVector3 = { x: 6.75, y: 8.125, z: 9.5 };
  assert.ok(vclose(R.preparePoint({ position: rest.translation, rotation: rest.rotation })(arm), target, 1e-12));
  const helperT: IAutoMovieRigidTransform = {
    position: { x: 7, y: 8, z: 9.5 }, rotation: { x: 0.5, y: -0.5, z: 0.5, w: 0.5 },
  };
  assert.ok(vclose(R.preparePoint(helperT)(helper), target, 1e-12));
  assert.throws(() => registeredHumanSkinRig(skeleton, [], "arm"), /leftUpperArm/u);
});

test("paired toe charts bind both copies of each web seam to the digit pivot", (): void => {
  const owners = ["foot", "toe.big", "toe.index", "toe.middle", "toe.ring", "toe.little"];
  owners.push(...owners.slice(1).map((name) => name + ".mirror"));
  const coordinates: number[] = [];
  const boneIndices: number[] = [];
  const expected: string[] = [];
  for (const side of ["right", "left"] as const)
    for (const digit of ["Hallux", "Toe2", "Toe3", "Toe4", "Toe5"]) {
      const index = expected.length / 2;
      coordinates.push(0, 0, 0, index + 1, 0, 0);
      const slot = side === "right" ? 0 : 1;
      boneIndices.push(slot, slot);
      expected.push(side + digit + "Proximal", side + digit + "Proximal");
    }
  const result = registeredToePalette({
    method: "linear", joints: ["rightToes", "leftToes"],
    weights: boneIndices.flatMap(() => [1, 0, 0, 0]),
    boneIndices: boneIndices.flatMap((slot) => [slot, slot, slot, slot]),
  }, {
    owners, coordinates: new Float64Array(coordinates),
    bodyMesh: { physicalVertices: {
      sources: owners.slice(1).map((_, id) => ({ domain: "human.skin.seam", id })),
      vertices: boneIndices.map((_, i) => Math.floor(i / 2)),
    } },
  });
  assert.deepEqual(boneIndices.map((_, i) => result.joints[result.boneIndices[4 * i]!]), expected);
});

test("the last web station anchors the toe and both palettes share the free pad weights", () => {
  // The oblique web meets the wall at stations 1 and 3. Station 4 lies
  // halfway through the transition to the distal pad at stations 5 to 7.
  const skin: IAutoMovieMeshSkin = {
    method: "linear", joints: ["rightFoot", "rightToes"],
    weights: Array.from({ length: 7 }, () => [0.2, 0.8, 0, 0]).flat(),
    boneIndices: Array.from({ length: 7 }, () => [0, 1, 0, 0]).flat(),
  };
  const indices = [0, 1, 2, 1, 2, 3, 2, 3, 4, 3, 4, 5];
  const palette = registeredToePalette(skin, {
    owners: ["root.toe.index", "toe.index"],
    coordinates: new Float64Array([0, 0, 0, 1, 1, 0, 1, 3, 0, 1, 4, 0, 1, 5, 0, 1, 7, 0, 0, 0, 0]),
    bodyMesh: { indices, physicalVertices: {
      vertices: [null, null, null, 0, null, null, 0],
      sources: [{ domain: "human.skin.seam", id: 0 }],
    } },
  });
  const restored = registeredBodyMesh({
    positions: new Array<number>(21).fill(0), indices, skin, normals: null, uvs: null,
  }, { joints: palette.joints, boneIndices: palette.boneIndices });
  assert.equal(restored.skin!.weights, palette.weights);
  assert.equal(skin.boneIndices[13], 1);
  assert.equal(skin.boneIndices[14], 1);
  assert.equal(Math.round(skin.weights[13]! * 65535) + Math.round(skin.weights[14]! * 65535), 52428);
  for (let i = 0; i < 7; ++i) {
    let total = 0;
    let digit = 0;
    for (let j = 4 * i; j < 4 * i + 4; ++j) {
      total += palette.weights[j]!;
      if (palette.joints[palette.boneIndices[j]!] === "rightToe2Proximal")
        digit += palette.weights[j]!;
    }
    assert.ok(Math.abs(total - 1) < 1e-6);
    assert.ok(Math.abs(digit - [0, 0, 0, 0.4, 0.8, 0.8, 0.4][i]!) < 1e-6);
  }
});

test("a vertex without a free influence follows the web or its toe and is named", (): void => {
  const strip = (influences: number[], slots: number[], notes?: IAutoMovieConstructionDiagnostic[]): number[] => {
    // The web reaches station 1, and the ray turns whole at station 3.5.
    const count = 8;
    const result: IAutoMovieMeshSkin = registeredToePalette({
      method: "linear", joints: ["leftFoot", "leftLowerLeg", "hips", "leftToes"],
      weights: Array.from({ length: count }, () => influences).flat(),
      boneIndices: Array.from({ length: count }, () => slots).flat(),
    }, {
      owners: ["leg.left", "toe.left.2"],
      coordinates: new Float64Array([0, 9, 0, 1, 0, 0, 1, 1, 0, 1, 2, 0, 1, 3, 0, 1, 4, 0, 1, 5, 0, 1, 6, 0]),
      bodyMesh: { indices: Array.from({ length: count - 2 }, (_, i) => [i, i + 1, i + 2]).flat() },
    }, notes);
    return Array.from({ length: count }, (_, v) => [0, 1, 2, 3].reduce((sum, k) =>
      sum + (result.joints[result.boneIndices[4 * v + k]!] === "leftToe2Proximal" ? result.weights[4 * v + k]! : 0), 0));
  };
  const free: IAutoMovieConstructionDiagnostic[] = [];
  const shared: number[] = strip([1, 0, 0, 0], [3, 0, 0, 0], free);
  assert.deepEqual(free, []);
  const notes: IAutoMovieConstructionDiagnostic[] = [];
  const crowded: number[] = strip([0.25, 0.25, 0.25, 0.25], [0, 1, 2, 3], notes);
  assert.deepEqual(crowded, shared.map((share) => (share < 0.5 ? 0 : 0.25)));
  assert.equal(notes.length, 1);
  assert.match(notes[0]!.detail, new RegExp(`^${shared.filter((share) => share > 0 && share < 1).length} vertices`, "u"));
});

test("a nail turns with its toe entirely and its border does not move the web", (): void => {
  // A strip runs from the foot along stations 0 to 6 of the toe. Its last
  // vertex belongs to the nail, whose own station starts again at zero.
  const count = 9;
  const skin: IAutoMovieMeshSkin = {
    method: "linear", joints: ["leftToes"],
    weights: Array.from({ length: count }, () => [1, 0, 0, 0]).flat(),
    boneIndices: new Array<number>(4 * count).fill(0),
  };
  const result: IAutoMovieMeshSkin = registeredToePalette(skin, {
    owners: ["leg.left", "toe.left.2", "toe.left.2.nail"],
    coordinates: new Float64Array([
      0, 9, 0, 1, 0, 0, 1, 1, 0, 1, 2, 0, 1, 3, 0, 1, 4, 0, 1, 5, 0, 1, 6, 0, 2, 0, 0,
    ]),
    bodyMesh: { indices: Array.from({ length: count - 2 }, (_, i) => [i, i + 1, i + 2]).flat() },
  });
  const shares: number[] = Array.from({ length: count }, (_, v) => {
    let sum = 0;
    for (let k = 4 * v; k < 4 * v + 4; ++k)
      if (result.joints[result.boneIndices[k]!] === "leftToe2Proximal") sum += result.weights[k]!;
    return sum;
  });
  // The web reaches station 1, so half of the free ray ends at station 3.5.
  assert.deepEqual([shares[0], shares[1], shares[2]], [0, 0, 0]);
  assert.ok(shares[3]! > 0 && shares[3]! < shares[4]! && shares[4]! < 1);
  assert.deepEqual([shares[5], shares[6], shares[7], shares[8]], [1, 1, 1, 1]);
});

test("toe charts retain separate pivots without changing the normalized drawing weights", (): void => {
  const survey: IAutoMovieModelProducts.ISkinPreparation = createRegisteredHumanSurvey();
  const rig: ReturnType<typeof registeredHumanSkinRig> = registeredHumanSkinRig(
    survey.skeleton, survey.bind!, survey.identity,
  );
  const carrier: IAutoMovieMeshSkin = {
    method: "linear", joints: ["leftFoot", "leftToes", "rightToes"],
    weights: [0.25, 0.75, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0],
    boneIndices: [0, 1, 1, 1, 2, 2, 2, 2, 1, 1, 1, 1],
  };
  const result: IAutoMovieMeshSkin = registeredToePalette(carrier, {
    owners: ["toe.right.5", "toe.left.2", "foot.left"],
    coordinates: new Float64Array([1, 0, 0, 0, 1, 0, 2, 0, 0]),
  });
  assert.equal(result.weights, carrier.weights);
  assert.equal(result.joints[result.boneIndices[0]!], "leftFoot");
  assert.equal(carrier.boneIndices[1], 1);
  assert.equal(result.joints[result.boneIndices[1]!], "leftToe2Proximal");
  assert.equal(result.joints[result.boneIndices[4]!], "rightToe5Proximal");
  assert.equal(result.joints[result.boneIndices[8]!], "leftToes");
  assert.equal(rig.bindings.get("leftToes")!.pivot, "leftHalluxProximal");
  for (const joint of ["leftToe2Proximal", "rightToe5Proximal", "leftHalluxProximal"] as const) {
    const p: IAutoMovieVector3 = survey.bind!.flatMap((path) => path.stations)
      .find((station) => station.joints.includes(joint))!.position;
    const local: IAutoMovieVector3 = R.preparePoint(rig.bindings.get(joint)!.inverseBind)(
      { x: p.z, y: p.y, z: -p.x },
    );
    assert.ok(vclose(local, { x: 0, y: 0, z: 0 }, 1e-12));
  }
});

test("compaction preserves shared rows while touching sheets remain independent", (): void => {
  const mesh: IAutoMovieMesh = {
    positions: new Array<number>(15).fill(0), normals: null, uvs: null, skin: null, indices: [],
    physicalVertices: {
      sources: [{ domain: "seam", id: 7 }, { domain: "tip", id: 7 }, { domain: "seam", id: 7 }],
      vertices: [2, null, 0, 1, 2],
    },
  };
  const map: IAutoMovieModelProducts.IBindMesh = registeredSkinMesh(
    "body", mesh, new Int32Array([-1, 0, 1, -1, 2, 3, 4]),
  );
  assert.deepEqual(map.rows, [1, 2, 4, 5, 6]);
  assert.deepEqual(map.physicalVertices, [1, 2, 1, 5, 1]);
  mesh.physicalVertices!.vertices[0] = 3;
  assert.throws(() => registeredSkinMesh("body", mesh, null), /physical source/u);
});

test("a registered palette shares packed geometry until each view asks for its own array", (): void => {
  const positions: Float32Array = Float32Array.of(0, 0, 0, 0, 1, 0, 0, 0, 1);
  const indices: Uint16Array = Uint16Array.of(0, 1, 2);
  const mesh: IAutoMovieMesh = {
    positions: [], indices: [], normals: null, uvs: null, skin: null,
    physicalVertices: {
      sources: [{ domain: "toe", id: 0 }], vertices: [0, null, null],
    },
  };
  attachPreparedMeshBuffers(mesh, { positions, indices });
  const palette: Pick<IAutoMovieMeshSkin, "joints" | "boneIndices"> = {
    joints: ["leftToes", "leftToe2Proximal"],
    boneIndices: Uint16Array.of(1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0),
  };
  assert.throws(() => registeredBodyMesh(mesh, palette), /body weights/u);
  mesh.skin = {
    method: "linear", joints: ["leftToes"], boneIndices: new Uint16Array(12),
    weights: [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0],
  };
  const bound: IAutoMovieMesh = registeredBodyMesh(mesh, palette);
  assert.equal(bound.skin!.boneIndices, palette.boneIndices);
  assert.equal(bound.skin!.weights, mesh.skin.weights);
  assert.equal(bound.physicalVertices, mesh.physicalVertices);
  assert.equal(mesh.skin.boneIndices[0], 0);
  for (const view of [mesh, bound]) {
    assert.equal(readPreparedMeshBuffers(view)!.positions, positions);
    assert.equal(readPreparedMeshBuffers(view)!.indices, indices);
  }
  bound.positions[0] = 1;
  assert.equal(readPreparedMeshBuffers(bound)!.positions, undefined);
  assert.equal(readPreparedMeshBuffers(mesh)!.positions, positions);
  assert.equal(mesh.positions[0], 0);
  assert.equal(readPreparedMeshBuffers(bound)!.indices, indices);
});
