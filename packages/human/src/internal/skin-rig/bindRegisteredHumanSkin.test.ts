import { vclose } from "@automovie/config";
import { AutoMovieGeometryRigidTransform as R } from "@automovie/geometry";
import type {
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
import { registeredBodyMesh } from "./registeredBodyMesh";
import { registeredHumanSkinRig } from "./registeredHumanSkinRig";
import { registeredSkinJoints } from "./registeredSkinJoints";
import { registeredSkinMesh } from "./registeredSkinMesh";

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
    restBones: [
      {
        bone: "leftUpperArm", parent: null, worldPosition: origin,
        localRotation: rest.rotation, worldRotation: rest.rotation,
      },
      {
        bone: "leftUpperArmTwist1", parent: "leftUpperArm",
        worldPosition: { ...origin, x: origin.x + 0.5 },
        localRotation: rest.rotation, worldRotation: rest.rotation,
      },
    ],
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

test("each toe is a pivot of its own beside the bone that moves them all", (): void => {
  const survey: IAutoMovieModelProducts.ISkinPreparation = createRegisteredHumanSurvey();
  const rig: ReturnType<typeof registeredHumanSkinRig> = registeredHumanSkinRig(
    survey.skeleton, survey.bind!, survey.identity,
  );
  const chart = ({ x, y, z }: IAutoMovieVector3): IAutoMovieVector3 => ({ x: z, y, z: -x });
  const stations = survey.bind!.flatMap((path) => path.stations);
  assert.deepEqual(
    rig.pivots.map(({ bone }) => bone).sort(),
    ["left", "right"].flatMap((side) => ["Hallux", "Toe2", "Toe3", "Toe4", "Toe5"].map((toe) => `${side}${toe}Proximal`)),
  );
  // The bone of the toes is no joint of the anatomy and stands at the first toe.
  assert.equal(rig.bindings.get("leftToes")!.pivot, "leftHalluxProximal");
  for (const { bone, carrier, parent, path } of rig.pivots) {
    const side: string = bone.startsWith("left") ? "left" : "right";
    assert.deepEqual([carrier, parent], [`${side}Toes`, `${side}Foot`]);
    const at: number = stations.findIndex(({ joints }) => joints.some((joint) => joint === bone));
    assert.deepEqual(path, stations.slice(at, at + path.length).map(({ position }) => chart(position)));
    // The way passes the joints of the toe and ends at its measured tip, which is no joint.
    assert.equal(path.length, bone.includes("Hallux") ? 3 : 4);
    assert.deepEqual(stations[at + path.length - 1]!.joints, []);
    const local: IAutoMovieVector3 = R.preparePoint(rig.bindings.get(bone)!.inverseBind)(path[0]!);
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

test("a registered palette shares the arrays of the mesh that it binds", (): void => {
  const positions: Float32Array = Float32Array.of(0, 0, 0, 0, 1, 0, 0, 0, 1);
  const indices: Uint16Array = Uint16Array.of(0, 1, 2);
  const mesh: IAutoMovieMesh = {
    positions, indices, normals: null, uvs: null, skin: null,
    physicalVertices: {
      sources: [{ domain: "toe", id: 0 }], vertices: [0, null, null],
    },
  };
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
  assert.equal(bound.positions, positions);
  assert.equal(bound.indices, indices);
});
