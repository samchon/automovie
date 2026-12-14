import assert from "node:assert/strict";
import { AutoMovieCoreImplicitSkinning } from "@automovie/core";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieHumanPreparedSkin,
  IAutoMovieHumanPreparedSkinMouthPart,
  IAutoMovieHumanSkinInstance,
  IAutoMovieHumanSkinInstanceSnapshot,
  IAutoMovieMesh,
  IAutoMovieMeshContact,
  IAutoMovieMeshMorphTarget,
  IAutoMovieResolvedBone,
} from "@automovie/interface";
import { test } from "vitest";

import type { IHumanSelfContact } from "../self-contact/IHumanSelfContact";
import { prepareHumanSelfContact } from "../self-contact/prepareHumanSelfContact";
import { createHumanSkinTubeFace } from "../test/skin-rig/createHumanSkinTubeFace";
import { createHumanSkinTubeFrames } from "../test/skin-rig/createHumanSkinTubeFrames";
import { createHumanSkinTubeMesh } from "../test/skin-rig/createHumanSkinTubeMesh";
import { prepareHumanSkinTube } from "../test/skin-rig/prepareHumanSkinTube";
import { createHumanSkinInstance } from "./createHumanSkinInstance";
import { prepareHumanSkin } from "./prepareHumanSkin";
import { restoreHumanSkin } from "./restoreHumanSkin";

let jawSkin: IAutoMovieHumanPreparedSkin | undefined;
function prepareJawSkin(): IAutoMovieHumanPreparedSkin {
  return jawSkin ??= prepareHumanSkin(
    createHumanSkinTubeMesh(), createHumanSkinTubeFrames(), {
      ...createHumanSkinTubeFace(),
      mouthPieces: [{
        name: "mouth.teeth.lower", indices: [0, 1, 2],
        positions: [0.08, 1.5, 0, 0.09, 1.5, 0, 0.08, 1.51, 0],
      }],
    },
  );
}

const teethPositions: number[] = [0.08, 1.5, 0, 0.09, 1.5, 0, 0.08, 1.51, 0];
let faceSkin: IAutoMovieHumanPreparedSkin | undefined;
function prepareFaceSkin(): IAutoMovieHumanPreparedSkin {
  return faceSkin ??= prepareHumanSkin(
    createHumanSkinTubeMesh(), createHumanSkinTubeFrames(), {
      ...createHumanSkinTubeFace(),
      contact: false,
      eyePieces: [{
        name: "eye.globe", indices: [0, 1, 2],
        positions: [0.08, 1.58, 0.032, 0.09, 1.58, 0.032, 0.08, 1.59, 0.032],
      }],
      mouthPieces: [{ name: "mouth.teeth.lower", indices: [0, 1, 2], positions: teethPositions.slice() }],
    },
  );
}

test("self-contact appends eye and tooth triangles in the same order at rest and in motion", (): void => {
  const prepared: IAutoMovieHumanPreparedSkin = prepareFaceSkin();
  const contact: IHumanSelfContact = prepareHumanSelfContact(prepared);
  assert.deepEqual(contact.parts, ["eye.globe", "mouth.teeth.lower"]);
  const offset: number = prepared.bodyMesh.positions.length;
  const start: number = offset / 3;
  assert.deepEqual([...contact.indices.slice(-6)], [start, start + 1, start + 2, start + 3, start + 4, start + 5]);
  assert.deepEqual(
    [...contact.triangleRegions.slice(-2)].map((index: number): string => contact.regions[index]!),
    ["eye.globe", "mouth.teeth.lower"],
  );
  const instance: IAutoMovieHumanSkinInstance = prepared.instantiate();
  try {
    const rest: Float64Array = contact.place(instance);
    assert.ok(instance.patch({ expressionWeights: { jawOpen: 1 } }).success);
    const posed: Float64Array = contact.place(instance);
    assert.equal(posed.length, offset + 18);
    assert.deepEqual(posed.subarray(0, offset), instance.positions());
    assert.deepEqual(posed.subarray(offset, offset + 9), instance.partPositions("eye.globe"));
    assert.deepEqual(posed.subarray(offset + 9), instance.partPositions("mouth.teeth.lower"));
    assert.notDeepEqual(posed.subarray(offset + 9), rest.subarray(offset + 9));
  } finally {
    instance.dispose();
  }
});

/**
 * @evidence contracts/development/common.md#meaningful-documentation The test distinguishes per-part reads from the first request for the posed body in each revision.
 * @evidence contracts/development/testing.md#behavioral-verification Count body projection requests across independent readers of two pose revisions.
 * @evidence contracts/development/testing.md#independent-expectations The lower teeth ride the jaw. Neither they nor the joint and weight readers consume the projected body. Only the first body read in each revision needs a solve.
 */
test("reading a mouth part does not project the whole body", (): void => {
  const prepared: IAutoMovieHumanPreparedSkin = prepareJawSkin();
  let calls: number = 0;
  let workspaces: number = 0;
  const instance: IAutoMovieHumanSkinInstance = createHumanSkinInstance(
    prepared,
    (): AutoMovieCoreImplicitSkinning.IMeshPlacement => {
      ++workspaces;
      return {
        project(): void { ++calls; },
        skin(): never { throw new Error("The body reader needs the placed skin."); },
      };
    },
  );
  try {
    for (const weight of [0, 1]) {
      assert.ok(instance.patch({ expressionWeights: { jawOpen: weight } }).success);
      instance.partPositions("mouth.teeth.lower");
      instance.resolvedBones();
      instance.morphWeights();
      assert.equal(calls, weight);
      assert.equal(workspaces, weight);
      assert.equal(instance.positions(), instance.positions());
      assert.equal(calls, weight + 1);
      assert.equal(workspaces, 1);
    }
  } finally {
    instance.dispose();
  }
});

/**
 * @evidence contracts/development/common.md#meaningful-documentation Reading the globe leaves the teeth untouched. Reading the teeth binds them once across jaw poses.
 * @evidence contracts/development/testing.md#behavioral-verification Observe reads of two meshes through the prepared shape, including repeated queries and a pose update.
 * @evidence contracts/development/testing.md#independent-expectations Resolving bones and placing a globe do not use the lower teeth. The unposed lower teeth lie at the input points and retain their own buffer after jaw motion.
 */
test("binds each independent part only when first read", (): void => {
  const positions: number[] = teethPositions;
  const prepared: IAutoMovieHumanPreparedSkin = prepareFaceSkin();
  let reads: number = 0;
  const teeth: IAutoMovieHumanPreparedSkinMouthPart = prepared.mouthMeshes[0]!;
  const instance: IAutoMovieHumanSkinInstance = createHumanSkinInstance({
    ...prepared,
    mouthMeshes: [{
      ...teeth,
      get mesh(): IAutoMovieMesh {
        ++reads;
        return teeth.mesh;
      },
    }],
  }, undefined);
  try {
    instance.resolvedBones();
    instance.partPositions("eye.globe");
    assert.throws((): void => { instance.partPositions("missing"); }, /no eye or mouth part/);
    assert.equal(reads, 0);
    const rest: Float64Array = instance.partPositions(teeth.name);
    const first: number = reads;
    assert.ok(first > 0);
    for (let i: number = 0; i < positions.length; ++i)
      // Preparation quantizes base attributes to single precision for the
      // compact archive: a metre-scale coordinate moves by at most half a
      // binary32 ulp, about 1.2e-7 m, far below any micrometre clearance.
      assert.ok(Math.abs(rest[i]! - positions[i]!) < 2e-7);
    assert.ok(instance.patch({ expressionWeights: { jawOpen: 1 } }).success);
    assert.equal(instance.partPositions(teeth.name), rest);
    assert.ok(Math.abs(rest[1]! - positions[1]!) > 1e-12);
    assert.equal(reads, first);
  } finally {
    instance.dispose();
  }
});

/**
 * @evidence contracts/development/common.md#meaningful-documentation A morph moves the skin under contact even while the carrier angles stay fixed.
 * @evidence contracts/development/testing.md#behavioral-verification Adduct both legs on a prepared tube. Move one thigh by an expression and the other by a speech shape, then restore the same fold without the shapes.
 * @evidence contracts/development/testing.md#independent-expectations Project the actual shaped points directly against the two fields. The two double precision routes must agree to one nanometre at every point.
 */
test("contact follows the expressed surface through speech and restore", (): void => {
  const base: IAutoMovieHumanPreparedSkin = prepareHumanSkinTube(true).skin;
  const fields: IAutoMovieMeshContact = base.bodyMesh.contact!;
  const left: number = fields.carriers.indexOf("leftUpperLeg");
  const right: number = fields.carriers.indexOf("rightUpperLeg");
  const contact: IAutoMovieMeshContact = { ...fields, pairs: [[left, right]] };
  function shape(name: string, region: number, distance: number): IAutoMovieMeshMorphTarget {
    const indices: number[] = Array.from(contact.vertexRegions).flatMap(
      (r: number, i: number): number[] => r === region ? [i] : [],
    );
    assert.ok(indices.length > 0);
    return { name, indices, positions: indices.flatMap((): number[] => [0, 0, distance]), normals: null };
  }
  const bodyMesh: IAutoMovieMesh = {
    ...base.bodyMesh,
    contact,
    targets: [
      shape("mouthSmileLeft", left, -0.01),
      shape("viseme_aa", right, 0.01),
    ],
  };
  const skin: IAutoMovieHumanPreparedSkin = restoreHumanSkin({ ...base, bodyMesh });
  const project: AutoMovieCoreImplicitSkinning.IProjectContact =
    AutoMovieCoreImplicitSkinning.prepareContact({
      ...contact,
      carriers: contact.carriers.map((name: AutoMovieHumanoidBone): number =>
        skin.restBones.findIndex((bone: IAutoMovieResolvedBone): boolean => bone.bone === name)),
      restBones: skin.restBones,
      restPositions: bodyMesh.positions,
      indices: bodyMesh.indices,
      restNormals: bodyMesh.normals,
    });
  const raw: IAutoMovieHumanSkinInstance = createHumanSkinInstance(skin, undefined);
  const drawn: IAutoMovieHumanSkinInstance = skin.instantiate();
  try {
    assert.ok(drawn.patch({ joints: [
      { bone: "leftUpperLeg", flexion: null, abduction: -15, twist: null },
      { bone: "rightUpperLeg", flexion: null, abduction: -15, twist: null },
    ] }).success);
    const folded: IAutoMovieHumanSkinInstanceSnapshot = drawn.snapshot();
    check();
    for (const name of ["mouthSmileLeft", "viseme_aa"]) {
      const expressionWeights: Record<string, number> = { [name]: 1 };
      assert.ok(drawn.patch({ expressionWeights }).success);
      expressionWeights[name] = 0;
      assert.ok(Math.abs(drawn.snapshot().expressionWeights[name]! - 1) < 1e-12);
      check();
    }
    assert.ok(drawn.restore(folded).success);
    check();
  } finally {
    raw.dispose();
    drawn.dispose();
  }

  function check(): void {
    assert.ok(raw.restore(drawn.snapshot()).success);
    const expected: Float64Array = raw.positions().slice();
    const { vertices, shifts }: AutoMovieCoreImplicitSkinning.IProjection =
      project(raw.resolvedBones(), expected);
    assert.ok(vertices.length > 0, "the thighs must touch");
    vertices.forEach((v: number, i: number): void => {
      for (let k: number = 0; k < 3; ++k)
        expected[3 * v + k] = expected[3 * v + k]! + shifts[3 * i + k]!;
    });
    const actual: Float64Array = drawn.positions();
    for (let i: number = 0; i < actual.length; i += 3) {
      const error: number = Math.hypot(
        expected[i]! - actual[i]!,
        expected[i + 1]! - actual[i + 1]!,
        expected[i + 2]! - actual[i + 2]!,
      );
      assert.ok(error <= 1e-9, `point ${i / 3}, revision ${drawn.poseRevision}, error ${error} m`);
    }
  }
});

/**
 * @evidence contracts/development/common.md#meaningful-documentation A viewer can draw a restored model without ever asking Human for body points.
 * @evidence contracts/development/testing.md#behavioral-verification Observe the contact carriers through two independently posed instances. Read the jaw and its teeth before requesting either body.
 * @evidence contracts/development/testing.md#independent-expectations The carrier table is a setup input. It must remain untouched through the independent oral queries, then be consumed by one shared preparation for both poses.
 */
test("body contact is prepared on the first body query across instances", (): void => {
  const base: IAutoMovieHumanPreparedSkin = prepareJawSkin();
  const fields: IAutoMovieMeshContact = base.bodyMesh.contact!;
  let reads: number = 0;
  const contact: IAutoMovieMeshContact = {
    ...fields,
    get carriers(): IAutoMovieMeshContact["carriers"] {
      ++reads;
      return fields.carriers;
    },
  };
  const skin: IAutoMovieHumanPreparedSkin = restoreHumanSkin({
    ...base, bodyMesh: { ...base.bodyMesh, contact },
  });
  const first: IAutoMovieHumanSkinInstance = skin.instantiate();
  const second: IAutoMovieHumanSkinInstance = skin.instantiate();
  try {
    assert.ok(first.patch({ expressionWeights: { jawOpen: 1 } }).success);
    assert.ok(first.resolvedBones().length > 0);
    const a: Float64Array = first.partPositions("mouth.teeth.lower");
    const b: Float64Array = second.partPositions("mouth.teeth.lower");
    assert.ok(Math.abs(a[1]! - b[1]!) > 1e-9);
    assert.equal(reads, 0);
    assert.ok(first.positions().length > 0);
    const prepared: number = reads;
    assert.ok(prepared > 0);
    assert.notEqual(first.positions(), second.positions());
    assert.equal(reads, prepared);
  } finally {
    first.dispose();
    second.dispose();
  }
});

/**
 * @evidence contracts/development/common.md#meaningful-documentation A CPU client needs one full expression table even when the same pose also requires strain.
 * @evidence contracts/development/testing.md#behavioral-verification Translate a smooth tube after reconstruction at full, zero and half weight. Count sparse-table preparations through the source deltas.
 * @evidence contracts/development/testing.md#independent-expectations A rigid post-strain translation of 20 mm moves every measured depth by exactly its weight times 20 mm. One change of pose cannot require the immutable source a second time. One nanometre covers double-precision roundoff.
 */
test("one expression table serves reconstruction and the final posed body", (): void => {
  const base: IAutoMovieHumanPreparedSkin = prepareHumanSkin(
    createHumanSkinTubeMesh(), createHumanSkinTubeFrames(), {
      ...createHumanSkinTubeFace(), contact: false, correctives: false,
    },
  );
  const source: IAutoMovieMesh = base.bodyMesh;
  const delta: number[] = source.positions.map(
    (_: number, i: number): number => i % 3 === 2 ? 0.02 : 0,
  );
  let reads: number = 0;
  const bodyMesh: IAutoMovieMesh = {
    ...source,
    skin: {
      ...source.skin!,
      strain: { maximum: 2, radii: source.skin!.joints.map((): number => 0.1) },
    },
    targets: [{
      name: "depth",
      normals: null,
      indices: null,
      get positions(): number[] {
        ++reads;
        return delta;
      },
    }],
  };
  const instance: IAutoMovieHumanSkinInstance = restoreHumanSkin({
    ...base, bodyMesh,
  }).instantiate();
  try {
    const neutral: Float64Array = instance.positions().slice();
    for (const weight of [1, 0, 0.5, 1]) {
      assert.ok(instance.patch({ expressionWeights: { depth: weight } }).success);
      const placed: Float64Array = instance.positions();
      for (let i: number = 2; i < placed.length; i += 3)
        assert.ok(Math.abs(placed[i]! - neutral[i]! - 0.02 * weight) <= 1e-9);
    }
    assert.equal(reads, 1);
  } finally {
    instance.dispose();
  }
});
