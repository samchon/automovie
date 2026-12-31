import assert from "node:assert/strict";

import { vclose } from "@automovie/config";
import {
  AutoMovieGeometryModelValidationOperations,
  AutoMovieGeometryPlainContentOperations,
  AutoMovieGeometryRigidTransform,
} from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanPreparedSkin,
  IAutoMovieHumanSharedSkeleton,
  IAutoMovieHumanSkinInstance,
  IAutoMovieMesh,
  IAutoMovieMeshMorphTarget,
  IAutoMovieMeshSkin,
  IAutoMovieModelProducts,
  IAutoMovieRigPose,
  IAutoMovieRigidTransform,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { beforeAll, describe, test } from "vitest";

import { AutoMovieHumanPreparedSkin } from "../../skeleton/skin/AutoMovieHumanPreparedSkin";
import { humanBindFindings } from "../model/humanBindFindings";
import { humanSkinIdentity } from "../model/humanSkinIdentity";
import { prepareHumanSkinSurface } from "../model/prepareHumanSkinSurface";
import { readHumanSkinJoints } from "../model/readHumanSkinJoints";
import { drawHumanArms } from "../profile-loft/limb/drawHumanArms";
import { HUMAN_TEST_PEOPLE } from "../test/people/HUMAN_TEST_PEOPLE";
import { createRegisteredHumanSurvey } from "../test/people/createRegisteredHumanSurvey";
import { assertSameData } from "../test/skin-rig/assertSameData";
import { createHumanTubeConstruction } from "../test/skin-rig/createHumanTubeConstruction";
import { stateHumanValues } from "../test/skin-rig/stateHumanValues";
import type { IHumanFaceSkin } from "./IHumanFaceSkin";
import type { IRegisteredHumanConstruction } from "./IRegisteredHumanConstruction";
import type { IRegisteredHumanSkin } from "./IRegisteredHumanSkin";
import { HUMAN_SKIN_ARCHIVE_LIMIT } from "./archive/HUMAN_SKIN_ARCHIVE_LIMIT";
import { bindRegisteredHumanSkin } from "./bindRegisteredHumanSkin";
import { compactHumanSkin } from "./compactHumanSkin";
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
  const arm: IAutoMovieVector3 = AutoMovieGeometryRigidTransform.preparePoint(entries[0]!.inverseBind)(point);
  const helper: IAutoMovieVector3 = AutoMovieGeometryRigidTransform.preparePoint(entries[1]!.inverseBind)(point);
  // Double precision quaternion round trips on metre-scale coordinates.
  assert.ok(vclose(AutoMovieGeometryRigidTransform.preparePoint(forward)(arm), point, 1e-12));
  const target: IAutoMovieVector3 = { x: 6.75, y: 8.125, z: 9.5 };
  assert.ok(vclose(AutoMovieGeometryRigidTransform.preparePoint({ position: rest.translation, rotation: rest.rotation })(arm), target, 1e-12));
  const helperT: IAutoMovieRigidTransform = {
    position: { x: 7, y: 8, z: 9.5 }, rotation: { x: 0.5, y: -0.5, z: 0.5, w: 0.5 },
  };
  assert.ok(vclose(AutoMovieGeometryRigidTransform.preparePoint(helperT)(helper), target, 1e-12));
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
    rig.pivots.map(({ bone }) => bone).sort((a, b) => a < b ? -1 : a > b ? 1 : 0),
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
    const local: IAutoMovieVector3 = AutoMovieGeometryRigidTransform.preparePoint(rig.bindings.get(bone)!.inverseBind)(path[0]!);
    assert.ok(vclose(local, { x: 0, y: 0, z: 0 }, 1e-12));
  }
});

test.each([16, 32])("Keep color and normal compaction idempotent across float fallback at %i rows", (rows): void => {
  for (const excess of [2 ** -26, 0.125]) {
    const colors = Array.from({ length: rows }, () => [0.5, -0, 1]).flat();
    const normals = Array.from({ length: rows }, () => [0.25, -0, 2]).flat();
    colors[colors.length - 1] = 1 + excess;
    normals[normals.length - 1] = 2 + excess;
    const target: IAutoMovieMeshMorphTarget = { name: "edge", positions: new Float32Array(rows * 3), normals };
    const bodyMesh: IAutoMovieMesh = {
      positions: new Float32Array(rows * 3), normals: null, uvs: null, indices: null, skin: null, colors, targets: [target],
    };
    const skin = { bodyMesh, eyeMeshes: [], mouthMeshes: [] };
    compactHumanSkin(skin);
    const once = structuredClone(bodyMesh);
    compactHumanSkin(skin);
    assert.deepEqual(bodyMesh, once);
    assert.equal(bodyMesh.colors![0], excess < 0.125 ? Math.fround(128 / 255) : 0.5);
    assert.equal(target.normals![0], excess < 0.125 ? Math.fround(4096 / 16383.5) : 0.25);
    assert.equal(target.normals![1], 0);
    assert.equal(bodyMesh.colors![1], 0);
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

/** Observe the raw face rows of one cold binding before compaction replaces their fields. */
function bindAndCheckFace(
  surface: IRegisteredHumanConstruction | IRegisteredHumanConstruction.IPacked,
  identity: string,
): IRegisteredHumanSkin {
  const raw: IAutoMovieMeshMorphTarget[] = [];
  const stages: string[] = [];
  try {
    const bound = bindRegisteredHumanSkin({
      ...surface,
      options: {
        ...surface.options,
        keep<I, O>(stage: string, run: (input: I) => O, input: I): O {
          stages.push(stage);
          const answer: O = run(input);
          if (stage === "face") {
            const face = answer as IHumanFaceSkin;
            for (const target of face.targets) {
              const copy: IAutoMovieMeshMorphTarget = { ...target };
              if (target.weight) copy.weight = structuredClone(target.weight);
              raw.push(copy);
            }
          }
          return answer;
        },
      },
    }, identity);
    const mesh = bound.prepared.bodyMesh;
    assert.deepEqual(stages, ["body", "face"]);
    assert.ok(raw.length > 0);
    const names = new Set<string>();
    for (const [index, source] of raw.entries()) {
      const stored = mesh.targets![index]!;
      assert.equal(stored.name, source.name);
      assert.deepEqual(stored.weight, source.weight);
      names.add(stored.name);
      const rows = source.indices?.length ?? mesh.positions.length / 3;
      assert.equal(source.positions.length, 3 * rows);
      if (source.indices) {
        assert.deepEqual(stored.indices, Uint32Array.from(source.indices));
        let previous = -1;
        for (const vertex of source.indices) {
          assert.ok(previous < vertex && vertex < mesh.positions.length / 3);
          previous = vertex;
        }
      } else assert.equal(stored.indices, source.indices);
      checkCells(source.positions, stored.positions, 1_048_576);
      if (source.normals === null) assert.equal(stored.normals, null);
      else {
        assert.equal(source.normals.length, 3 * rows);
        if (source.normals.some((x) => Math.abs(x) > 2))
          assert.deepEqual(stored.normals, Float32Array.from(source.normals));
        else checkCells(source.normals, stored.normals!, 16_383.5);
      }
    }
    assert.equal(names.size, raw.length);
    return bound;
  } finally {
    // Never keep the face's uncompressed rows through archive or playback.
    raw.length = 0;
  }
}

/** The stored grid cell contains the raw value, including its lower tie and excluding its upper tie. */
function checkCells(raw: ArrayLike<number>, stored: ArrayLike<number>, steps: number): void {
  assert.equal(stored.length, raw.length);
  for (let i = 0; i < raw.length; ++i) {
    const value = stored[i]!;
    const cell = Math.round(value * steps);
    const offset = raw[i]! * steps - cell;
    assert.ok(offset >= -0.5 && offset < 0.5);
    assert.equal(value, cell === 0 ? 0 : Math.fround(cell / steps));
  }
}

test("the registered tube carries every raw face row to its own compact cell", (): void => {
  const source = createHumanTubeConstruction(1, { contact: false });
  const bound = bindAndCheckFace(source, "tube");
  const fresh = bindRegisteredHumanSkin(source, "tube");
  assert.deepEqual(bound.prepared.bodyMesh, fresh.prepared.bodyMesh);
  assert.deepEqual(bound.prepared.constructionDiagnostics, fresh.prepared.constructionDiagnostics);
  assert.deepEqual(bound.prepared.pieceDiagnostics, fresh.prepared.pieceDiagnostics);
});

test("Restore the six binding checks lost during neutral surface setup", (): void => {
  const survey: IAutoMovieModelProducts.ISkinPreparation = createRegisteredHumanSurvey(HUMAN_TEST_PEOPLE.unequalWoman);
  const fullBind = survey.bind!;
  const halfCount: number = Math.max(1, Math.floor(fullBind.length / 2));

  // Verify single-pass bind reads at both N and 2N paths, including missing-path failure,
  // edit, undo, and downstream sketch RangeError attribution separate from bind findings.
  for (const count of [halfCount, fullBind.length]) {
    const lines = fullBind.slice(0, count);
    const skeleton: IAutoMovieHumanSharedSkeleton = {
      ...survey.skeleton,
      centerlines: survey.skeleton.centerlines.filter((line) => lines.some((item) => item.id === line.id)),
    };
    let findingReads: number = 0;
    const findingErrors = humanBindFindings({
      skeleton,
      get bind() {
        ++findingReads;
        return lines;
      },
    });
    assert.deepEqual(findingErrors, []);
    assert.equal(findingReads, 1, `humanBindFindings read bind ${findingReads} times at ${count} paths`);

    // Missing bind path must fail at ["bind"] with a single bind read and zero arm sketching.
    let missingReads: number = 0;
    let armCalls: number = 0;
    const missing = prepareHumanSkinSurface({
      ...survey,
      skeleton,
      get bind() {
        ++missingReads;
        return lines.slice(1);
      },
    }, undefined, (request) => {
      ++armCalls;
      return drawHumanArms(request);
    });
    assert.equal(missing.success, false);
    assert.equal(missingReads, 1, `prepareHumanSkinSurface read bind ${missingReads} times on missing path at ${count}`);
    assert.equal(armCalls, 0);
    assert.deepEqual(missing.errors.map(({ segments }) => segments), [["bind"]]);
  }

  // Identity digests once and reads bind once; undo restores exact identity.
  let identities: number = 0;
  let idBindReads: number = 0;
  const id = humanSkinIdentity(
    {
      digest(input) {
        ++identities;
        return AutoMovieGeometryPlainContentOperations.digestPlainContent(input);
      },
    },
    {
      ...survey,
      get bind() {
        ++idBindReads;
        return fullBind;
      },
    },
  );
  assert.deepEqual({ identities, idBindReads }, { identities: 1, idBindReads: 1 });
  const editedId = humanSkinIdentity(
    { digest: AutoMovieGeometryPlainContentOperations.digestPlainContent },
    { ...survey, bind: fullBind.slice(1) },
  );
  assert.notEqual(editedId, id);
  assert.equal(
    humanSkinIdentity({ digest: AutoMovieGeometryPlainContentOperations.digestPlainContent }, survey),
    id,
  );

  // Downstream RangeError during sketching must read bind once and attribute to ["surface", "sketch"], not ["bind"].
  let surfaceBindReads: number = 0;
  let sketchAttempts: number = 0;
  const failed = prepareHumanSkinSurface(
    {
      ...survey,
      identity: id,
      get bind() {
        ++surfaceBindReads;
        return fullBind;
      },
    },
    undefined,
    () => {
      ++sketchAttempts;
      throw new RangeError("synthetic downstream sketch failure");
    },
  );
  assert.equal(failed.success, false);
  assert.equal(surfaceBindReads, 1);
  assert.equal(sketchAttempts, 1);
  assert.deepEqual(failed.errors.map(({ segments }) => segments), [["surface", "sketch"]]);
  assert.match(failed.errors[0]!.reason, /synthetic downstream sketch failure/u);
});

// Her sides are no reflections of each other, so both halves of her skin are drawn and meet in the middle.
describe("a registered woman with unequal sides, with material coordinates and no self-contact", () => {
  const counts: AutoMovieHumanPreparedSkin.ISubStageProfile[] = [];
  const drawings: Parameters<typeof drawHumanArms>[0][] = [];
  const survey: IAutoMovieModelProducts.ISkinPreparation = createRegisteredHumanSurvey(HUMAN_TEST_PEOPLE.unequalWoman);
  let identity: string;
  let identities = 0;
  let bindReads = 0;
  let surface: IRegisteredHumanConstruction.IPacked;
  let bound: IRegisteredHumanSkin;
  let restored: IAutoMovieHumanPreparedSkin;
  let bytes: Uint8Array;

  beforeAll((): void => {
    identity = humanSkinIdentity({ digest: (input) => {
      ++identities;
      return AutoMovieGeometryPlainContentOperations.digestPlainContent(input);
    } }, survey);
    const result = prepareHumanSkinSurface({
      ...survey, identity,
      get bind() { ++bindReads; return survey.bind!; },
    }, undefined, (request) => {
      drawings.push(request);
      return drawHumanArms(request);
    });
    if (!result.success) assert.fail(JSON.stringify(result.errors));
    surface = result.value;
  }, 120_000);

  beforeAll((): void => {
    bound = bindAndCheckFace({
      ...surface,
      options: {
        ...surface.options,
        onSubStage(entry): void { counts.push(entry); },
        onContactProgress(): never { return assert.fail("The construction excluded contact."); },
      },
    }, identity);
  }, 120_000);

  beforeAll((): void => {
    bytes = AutoMovieHumanPreparedSkin.encode(bound.prepared, identity, HUMAN_SKIN_ARCHIVE_LIMIT);
    restored = AutoMovieHumanPreparedSkin.decode(bytes, identity, bytes.length);
  }, 120_000);

  test("the surface takes both shoulders from the native bind at the declared accuracy", (): void => {
    const native = readHumanSkinJoints(survey.bind!, "human.skin");
    assert.ok(native.success);
    assert.deepEqual({ identities, bindReads, drawings: drawings.length }, { identities: 1, bindReads: 1, drawings: 1 });
    const drawing = drawings[0]!;
    assert.ok(drawing.ridge?.depths?.length);
    assert.deepEqual(drawing.hands[0]!.own.leftUpperArm, native.value.leftUpperArm);
    assert.deepEqual(drawing.hands[0]!.own.leftHand, native.value.leftHand);
    assert.equal(drawing.hands.length, 2);
    for (const [left, right] of [["leftUpperArm", "rightUpperArm"], ["leftHand", "rightHand"]] as const) {
      const [x, y, z]: AutoMovieVector3Tuple = native.value[right]!;
      assert.deepEqual(drawing.hands[1]!.own[left], [0 - x, y, z]);
    }
    assert.deepEqual(surface.bind, survey.bind);
    assert.equal(surface.options.accuracy, survey.construction.accuracy);
    assert.equal(surface.options.revision, identity);
    assert.ok(surface.options.diagnostics);
    assert.ok(surface.mesh.indices.length > 0);
  });

  test("a single authored binding and triangle fan serve the face, both calves, hinges and swings", (): void => {
    const { bodyMesh, stages } = bound.prepared;
    const vertices: number = bodyMesh.positions.length / 3;
    assert.equal(surface.options.contact, false);
    assert.equal(bodyMesh.contact, undefined);
    // The binding keeps the vertices that a triangle of the surface uses, and no other.
    const present = new Uint8Array(surface.mesh.positions.length / 3);
    for (const index of surface.mesh.indices) present[index] = 1;
    assert.equal(vertices, present.reduce((total, used) => total + used, 0));
    assert.deepEqual(stages.map(({ stage }) => stage), [
      "skeleton", "coordinates", "weights", "normals", "bodyWeights", "bodyCorrectives",
      "eyes", "faceBinding", "lining", "faceUnits", "mouth", "model",
    ]);
    const bindings = counts.filter(({ subStage }) => subStage === "authored" || subStage === "heat");
    assert.deepEqual(bindings.map((row) => [row.stage, row.subStage, row.counts?.vertices]),
      [["bodyWeights", "authored", vertices]]);
    const names: string[] = bodyMesh.targets!.map(({ name }) => name);
    assert.equal(new Set(names).size, names.length);
    assert.deepEqual(counts.filter(({ subStage }) => subStage === "compact").map((row) => row.counts),
      [{ bodyVertices: vertices, bodyTargets: names.length, eyeMeshes: bound.prepared.eyeMeshes.length,
        mouthMeshes: bound.prepared.mouthMeshes.length }]);
    for (const pattern of [/^leftLowerLeg_/u, /^rightLowerLeg_/u, /_boneEnd$/u, /_swing_/u, /^jaw_/u])
      assert.ok(names.some((name) => pattern.test(name)), String(pattern));
    const fans = counts.filter(({ subStage }) => subStage === "targetShapeFan");
    assert.deepEqual(fans.map((row) => row.counts?.fanVertices), [vertices]);
    assert.deepEqual(fans.map((row) => row.counts?.fanIndices), [bodyMesh.indices!.length]);
  });

  test("the skin and its rig make a valid model, whose edges have two triangles each", (): void => {
    const report: ReturnType<typeof AutoMovieGeometryModelValidationOperations.validateModel> = AutoMovieGeometryModelValidationOperations.validateModel({ model: bound.prepared.model });
    assert.deepEqual(report.success ? [] : report.errors.map(({ path, reason }) => `${path}: ${reason}`), []);
  });

  test("the archived skin preserves channel order, pivot weights, findings and every stored byte", (): void => {
    const { prepared, skin } = bound;
    assert.deepEqual(restored.stages, []);
    assertSameData(restored.coordinates, prepared.coordinates, "coordinates");
    assert.deepEqual(restored.restBones, prepared.restBones);
    assert.deepEqual(restored.model.rig, prepared.model.rig);
    assertSameData(restored.bodyMesh, prepared.bodyMesh, "bodyMesh");
    assertSameData(restored.eyeMeshes, prepared.eyeMeshes, "eyeMeshes");
    assertSameData(restored.mouthMeshes, prepared.mouthMeshes, "mouthMeshes");
    assert.deepEqual(restored.constructionDiagnostics, prepared.constructionDiagnostics);
    assert.deepEqual(restored.pieceDiagnostics, prepared.pieceDiagnostics);
    assertSameData(AutoMovieHumanPreparedSkin.encode(restored, identity, bytes.length), bytes, "archive");
    const registered: IAutoMovieMeshSkin = skin.bodyMesh.skin!;
    const drawing: IAutoMovieMeshSkin = restored.bodyMesh.skin!;
    assert.deepEqual(skin.meshes[0]!.corrections, restored.bodyMesh.targets!.map(({ name }) => name));
    assert.deepEqual(skin.joints.map(({ joint }) => joint), registered.joints);
    assertSameData(registered.weights, drawing.weights, "weights");
    const stride: number = drawing.influences!;
    assert.equal(stride, 8);
    assert.equal(drawing.weights.length, stride * restored.bodyMesh.positions.length / 3);
    const pivots = new Set<string>();
    for (let row: number = 0; row < drawing.weights.length; row += stride) {
      let sum: number = 0;
      for (let slot: number = row; slot < row + stride; ++slot) {
        const value: number = drawing.weights[slot]!;
        const share: number = Math.round(value * 65535);
        assert.equal(Math.fround(share / 65535), value);
        sum += share;
        const index: number = registered.boneIndices[slot]!;
        if (share && index >= drawing.joints.length) pivots.add(registered.joints[index]!);
      }
      assert.equal(sum, 65535);
    }
    for (const side of ["left", "right"])
      assert.ok(pivots.has(side + "Toe2Proximal"));
  });

  test("five poses survive late, backward and repeated reads without preparing another skin", (): void => {
    const before: number = counts.length;
    const values: Parameters<typeof stateHumanValues>[0][] = [
      {}, { jawOpen: 0.6, mouthClose: 0.6 },
      { eyeBlinkLeft: 1, eyeBlinkRight: 1, mouthSmileLeft: 0.75, mouthSmileRight: 0.75 },
      { rightUpperArm: { x: 45 } },
      { jawOpen: 0.5, mouthFunnel: 0.5, eyeBlinkLeft: 1 },
    ];
    const poses: IAutoMovieRigPose[] = values.map((row) => ({ root: null, values: stateHumanValues(row) }));
    const replay: IAutoMovieHumanSkinInstance = restored.instantiate();
    try {
      const samples: Float64Array[] = poses.map((pose) => {
        const fresh: IAutoMovieHumanSkinInstance = bound.prepared.instantiate();
        try {
          const result = fresh.applyPose(pose);
          assert.ok(result.success);
          assert.deepEqual(result.warnings ?? [], []);
          const sample: Float64Array = fresh.positions().slice();
          assert.deepEqual(fresh.missed(), []);
          return sample;
        } finally {
          fresh.dispose();
        }
      });
      for (const sample of samples.slice(1)) assert.notDeepEqual(sample, samples[0]);
      for (const i of [4, 3, 1, 0, 2, 4, 4, 0]) {
        const result = replay.applyPose(poses[i]!);
        assert.ok(result.success);
        assert.deepEqual(result.warnings ?? [], []);
        assertSameData(replay.positions(), samples[i], `pose[${i}]`);
        assert.deepEqual(replay.missed(), []);
      }
    } finally {
      replay.dispose();
    }
    assert.equal(counts.length, before);
  });

  test("appearance changes consume the bound surface and restore its colour without another binding", (): void => {
    const before: number = counts.length;
    const apply = (prepared: IAutoMovieHumanPreparedSkin, melanin: number): AutoMovieHumanPreparedSkin.IDressedModel =>
      AutoMovieHumanPreparedSkin.dress(prepared, {
        pigmentation: { melanin, eumelaninShare: 0.7, haemoglobin: 0.02, iris: "green" },
      }, 256);
    const first = apply(bound.prepared, 0.1);
    const second = apply(bound.prepared, 0.5);
    const copy = apply(restored, 0.1);
    assertSameData(copy, first, "dressed");
    const a = first.model.parts[0]!.geometry;
    const b = second.model.parts[0]!.geometry;
    assert.ok(a.type === "mesh" && b.type === "mesh");
    assert.notDeepEqual(a.mesh.colors, b.mesh.colors);
    assertSameData(a.mesh.positions, b.mesh.positions, "positions");
    assertSameData(a.mesh.skin, b.mesh.skin, "skin");
    assertSameData(a.mesh.targets, b.mesh.targets, "targets");
    assert.equal(counts.length, before);
  });
});
