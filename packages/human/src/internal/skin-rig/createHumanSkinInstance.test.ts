import {
  AutoMovieGeometryImplicitSkinning,
  AutoMovieGeometryQuaternion as Q,
} from "@automovie/geometry";
import assert from "node:assert/strict";

import type {
  IAutoMovieHumanPreparedSkin,
  IAutoMovieHumanSkinInstance,
  IAutoMovieHumanSkinInstanceSnapshot,
  IAutoMovieMesh,
  IAutoMovieMeshContact,
  IAutoMovieMeshMorphTarget,
  IAutoMovieResolvedBone,
} from "@automovie/interface";
import { test } from "vitest";

import { AutoMovieHumanPreparedSkin as Skin } from "../../skeleton/skin/AutoMovieHumanPreparedSkin";
import type { IHumanSelfContact } from "../self-contact/IHumanSelfContact";
import { prepareHumanSelfContact } from "../self-contact/prepareHumanSelfContact";
import { createHumanTubeConstruction } from "../test/skin-rig/createHumanTubeConstruction";
import { bindHumanTube } from "../test/skin-rig/bindHumanTube";
import { stateHumanValues } from "../test/skin-rig/stateHumanValues";
import { createHumanSkinInstance } from "./createHumanSkinInstance";
import { restoreHumanSkin } from "./restoreHumanSkin";

let jawSkin: IAutoMovieHumanPreparedSkin | undefined;
function prepareJawSkin(): IAutoMovieHumanPreparedSkin {
  return jawSkin ??= Skin.prepare(createHumanTubeConstruction(1, {
    mouthPieces: [{
      name: "mouth.teeth.lower", joint: "jaw", material: "human.enamel", indices: [0, 1, 2],
      positions: [0.08, 1.5, 0, 0.09, 1.5, 0, 0.08, 1.51, 0],
    }],
  }));
}

const teethPositions: number[] = [0.08, 1.5, 0, 0.09, 1.5, 0, 0.08, 1.51, 0];
let faceSkin: IAutoMovieHumanPreparedSkin | undefined;
function prepareFaceSkin(): IAutoMovieHumanPreparedSkin {
  return faceSkin ??= Skin.prepare(createHumanTubeConstruction(1, {
    contact: false,
    eyePieces: [{
      name: "eye.globe", joint: "rightEye", indices: [0, 1, 2],
      positions: [0.08, 1.58, 0.032, 0.09, 1.58, 0.032, 0.08, 1.59, 0.032],
    }],
    mouthPieces: [{
      name: "mouth.teeth.lower", joint: "jaw", material: "human.enamel",
      indices: [0, 1, 2], positions: teethPositions.slice(),
    }],
  }));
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
    assert.ok(instance.patch({ values: stateHumanValues({ jawOpen: 1 }) }).success);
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

test("only the first body read of each instance prepares its influence rows", (): void => {
  const base: IAutoMovieHumanPreparedSkin = prepareFaceSkin();
  const skin = base.bodyMesh.skin!;
  const copies = { indices: 0, weights: 0 };
  function counted(values: ArrayLike<number>, key: keyof typeof copies): number[] {
    const rows: number[] = Array.from(values);
    Object.defineProperty(rows, Symbol.iterator, {
      value(): ArrayIterator<number> {
        ++copies[key];
        return rows.values();
      },
    });
    return rows;
  }
  const prepared: IAutoMovieHumanPreparedSkin = restoreHumanSkin({
    ...base,
    bodyMesh: { ...base.bodyMesh, skin: {
      ...skin,
      weights: counted(skin.weights, "weights"),
      boneIndices: counted(skin.boneIndices, "indices"),
    } },
  });
  const a = prepared.instantiate();
  const b = prepared.instantiate();
  const control = base.instantiate();
  try {
    for (const instance of [a, b]) {
      assert.deepEqual(instance.resolvedBones(), control.resolvedBones());
      assert.deepEqual(instance.morphWeights(), control.morphWeights());
      assert.deepEqual(instance.partPositions("eye.globe"), control.partPositions("eye.globe"));
    }
    assert.deepEqual(copies, { indices: 0, weights: 0 });
    for (const [i, value] of [1, 0.5, 0, 0.5, 1].entries()) {
      const pose = { root: null, values: stateHumanValues({ jawOpen: value }) };
      const single = base.instantiate();
      try {
        assert.deepEqual(a.applyPose(pose).warnings, single.applyPose(pose).warnings);
        assert.deepEqual(a.resolvedBones(), single.resolvedBones());
        const expected: Float64Array = single.positions().slice();
        assert.deepEqual(a.positions(), expected);
        assert.deepEqual(copies, { indices: i === 0 ? 1 : 2, weights: i === 0 ? 1 : 2 });
        assert.ok(b.applyPose(pose).success);
        assert.deepEqual(b.positions(), expected);
        assert.notEqual(a.positions(), b.positions());
        assert.deepEqual(a.positions(), expected);
        assert.deepEqual(copies, { indices: 2, weights: 2 });
      } finally {
        single.dispose();
      }
    }
  } finally {
    control.dispose();
    a.dispose();
    b.dispose();
  }
});

test("a mouth part stands the same whether or not the body was read before it", (): void => {
  const prepared: IAutoMovieHumanPreparedSkin = prepareJawSkin();
  const [alone, after] = [prepared.instantiate(), prepared.instantiate()];
  try {
    for (const weight of [0, 1, 0.4]) {
      for (const instance of [alone, after])
        assert.ok(instance.patch({ values: stateHumanValues({ jawOpen: weight }) }).success);
      after.positions();
      assert.deepEqual(alone.partPositions("mouth.teeth.lower"), after.partPositions("mouth.teeth.lower"));
      assert.deepEqual(alone.positions(), after.positions());
    }
  } finally {
    alone.dispose();
    after.dispose();
  }
});

test("what a skin does not meet is named for the pose and the parts that were read", (): void => {
  const face: IAutoMovieHumanPreparedSkin = prepareFaceSkin();
  const prepared: IAutoMovieHumanPreparedSkin = {
    ...face, mouthMeshes: [{ ...face.mouthMeshes[0]!, name: "mouth.tongue" }],
  };
  const missing = (
    miss: AutoMovieGeometryImplicitSkinning.IMiss,
  ) => (): AutoMovieGeometryImplicitSkinning.IMeshPlacement => ({
    project(): AutoMovieGeometryImplicitSkinning.IMiss | undefined {
      return instance.poseRevision === 0 ? miss : undefined;
    },
    skin(): never { throw new Error("Both readers need the placed skin."); },
  });
  const instance: IAutoMovieHumanSkinInstance = createHumanSkinInstance(
    prepared,
    missing({ load: 0.25, stretched: false, leaned: false, flat: 0 }),
    new Map([["mouth.tongue", missing({ load: 0, stretched: true, leaned: true, flat: 3 })]]),
  );
  const told = (): string[] => instance.missed().map(({ severity, reason }) => `${severity}: ${reason}`);
  try {
    assert.deepEqual(told(), []);
    instance.partPositions("eye.globe");
    assert.deepEqual(told(), []);
    instance.partPositions("mouth.tongue");
    assert.equal(told().length, 1);
    assert.match(told()[0]!, /^warning: .*"mouth\.tongue".*longer.*leans.*3 of its vertices/u);
    instance.positions();
    assert.equal(told().length, 2);
    assert.match(told()[0]!, /^warning: .*"body".*25\.0 percent/u);
    // The next pose has read nothing, and then meets all that is asked.
    assert.ok(instance.patch({ values: stateHumanValues({ jawOpen: 1 }) }).success);
    assert.deepEqual(told(), []);
    instance.positions();
    instance.partPositions("mouth.tongue");
    assert.deepEqual(told(), []);
  } finally {
    instance.dispose();
  }
  assert.throws((): void => { instance.missed(); }, /disposed/);
});

test("a pose is told past its limit where the rig stops it", (): void => {
  const instance: IAutoMovieHumanSkinInstance = createHumanSkinInstance(prepareFaceSkin(), undefined);
  const admits = (bone: string, angles: Readonly<Record<string, number>>): boolean => {
    const values = stateHumanValues({ [bone]: angles });
    const update = instance.applyPose({ root: null, values });
    assert.ok(update.success);
    assert.deepEqual(instance.snapshot().pose.values, values);
    assert.ok((update.warnings ?? []).every(({ reason }) => reason.includes(bone)));
    return !update.warnings;
  };
  const knee = { of: "rightLowerLeg", axis: "flexion" };
  try {
    assert.ok(admits("rightLowerLeg", { flexion: 120 }));
    assert.equal(instance.valueOf(knee), 120);
    assert.ok(!admits("rightLowerLeg", { flexion: 300 }));
    assert.ok(instance.valueOf(knee)! >= 120 && instance.valueOf(knee)! < 180);
    // The knee has no turn aside.
    assert.ok(!admits("rightLowerLeg", { flexion: 90, abduction: 5 }));
    assert.equal(instance.valueOf({ of: "rightLowerLeg", axis: "abduction" }), null);
    // The arm rises forward and not as far behind.
    assert.ok(admits("rightUpperArm", { x: 90, y: 0 }));
    assert.ok(!admits("rightUpperArm", { x: -120, y: 0 }));
    // A flexed hip opens wider than a straight one.
    assert.ok(!admits("rightUpperLeg", { flexion: 0, abduction: 55 }));
    assert.ok(admits("rightUpperLeg", { flexion: 90, abduction: 55 }));
  } finally {
    instance.dispose();
  }
});

test("a part rests where its piece was built and moves in its own buffer", (): void => {
  const positions: number[] = teethPositions;
  const instance: IAutoMovieHumanSkinInstance = prepareFaceSkin().instantiate();
  try {
    assert.throws((): void => { instance.partPositions("missing"); }, /no eye or mouth part/);
    const rest: Float64Array = instance.partPositions("mouth.teeth.lower");
    for (let i: number = 0; i < positions.length; ++i)
      // Preparation quantizes base attributes to single precision for the
      // compact archive: a metre-scale coordinate moves by at most half a
      // binary32 ulp, about 1.2e-7 m, far below any micrometre clearance.
      assert.ok(Math.abs(rest[i]! - positions[i]!) < 2e-7);
    assert.ok(instance.patch({ values: stateHumanValues({ jawOpen: 1 }) }).success);
    assert.equal(instance.partPositions("mouth.teeth.lower"), rest);
    assert.ok(Math.abs(rest[1]! - positions[1]!) > 1e-12);
  } finally {
    instance.dispose();
  }
});

test("contact follows the expressed surface through expression and restore", (): void => {
  const base: IAutoMovieHumanPreparedSkin = bindHumanTube(true).skin;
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
      shape("mouthFrownRight", right, 0.01),
    ],
  };
  const skin: IAutoMovieHumanPreparedSkin = restoreHumanSkin({ ...base, bodyMesh });
  const project: AutoMovieGeometryImplicitSkinning.IProjectContact =
    AutoMovieGeometryImplicitSkinning.prepareContact({
      ...contact,
      carriers: contact.carriers.map((name: string): number =>
        skin.restBones.findIndex((bone: IAutoMovieResolvedBone): boolean => bone.bone === name)),
      restBones: skin.restBones,
      restPositions: bodyMesh.positions,
      indices: bodyMesh.indices,
      restNormals: bodyMesh.normals,
    });
  const raw: IAutoMovieHumanSkinInstance = createHumanSkinInstance(skin, undefined);
  const drawn: IAutoMovieHumanSkinInstance = skin.instantiate();
  try {
    assert.ok(drawn.patch({ values: stateHumanValues({
      leftUpperLeg: { abduction: -15 },
      rightUpperLeg: { abduction: -15 },
    }) }).success);
    const folded: IAutoMovieHumanSkinInstanceSnapshot = drawn.snapshot();
    check();
    for (const name of ["mouthSmileLeft", "mouthFrownRight"]) {
      const stated: { coordinate: { of: string }; value: number } = { coordinate: { of: name }, value: 1 };
      assert.ok(drawn.patch({ values: [stated] }).success);
      stated.value = 0;
      assert.equal(drawn.valueOf({ of: name }), 1);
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
    const { vertices, shifts }: AutoMovieGeometryImplicitSkinning.IProjection =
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

test("two instances of one skin pose apart", (): void => {
  const skin: IAutoMovieHumanPreparedSkin = prepareJawSkin();
  const [first, second] = [skin.instantiate(), skin.instantiate()];
  try {
    assert.ok(first.patch({ values: stateHumanValues({ jawOpen: 1 }) }).success);
    const [a, b] = [first.partPositions("mouth.teeth.lower"), second.partPositions("mouth.teeth.lower")];
    assert.ok(Math.abs(a[1]! - b[1]!) > 1e-9);
    assert.notEqual(first.positions(), second.positions());
    assert.notDeepEqual(first.positions(), second.positions());
  } finally {
    first.dispose();
    second.dispose();
  }
});

test("an expression moves the posed body by its share of the target", (): void => {
  const base: IAutoMovieHumanPreparedSkin = Skin.prepare(createHumanTubeConstruction(1, { contact: false }));
  const source: IAutoMovieMesh = base.bodyMesh;
  const delta: number[] = Array.from(
    source.positions,
    (_: number, i: number): number => i % 3 === 2 ? 0.02 : 0,
  );
  const bodyMesh: IAutoMovieMesh = {
    ...source,
    skin: {
      ...source.skin!,
      strain: { maximum: 2, radii: source.skin!.joints.map((): number => 0.1) },
    },
    targets: [{
      name: "mouthSmileLeft",
      normals: null,
      indices: null,
      positions: delta,
    }],
  };
  const instance: IAutoMovieHumanSkinInstance = restoreHumanSkin({
    ...base, bodyMesh,
  }).instantiate();
  try {
    const neutral: Float64Array = instance.positions().slice();
    for (const weight of [1, 0, 0.5, 1]) {
      assert.ok(instance.patch({ values: stateHumanValues({ mouthSmileLeft: weight }) }).success);
      const placed: Float64Array = instance.positions();
      for (let i: number = 2; i < placed.length; i += 3)
        assert.ok(Math.abs(placed[i]! - neutral[i]! - 0.02 * weight) <= 1e-9);
    }
  } finally {
    instance.dispose();
  }
});

test("positions() is one buffer within a pose and returns with the pose", (): void => {
  const skin: IAutoMovieHumanPreparedSkin = prepareJawSkin();
  const instance: IAutoMovieHumanSkinInstance = skin.instantiate();
  try {
    assert.ok(instance.patch({ values: stateHumanValues({ jawOpen: 0.4 }) }).success);
    const rev1: number = instance.poseRevision;
    const p1: Float64Array = instance.positions();
    const p2: Float64Array = instance.positions();
    const p3: Float64Array = instance.positions();
    // Repeated reads at the same poseRevision return the exact cached buffer.
    assert.equal(p2, p1);
    assert.equal(p3, p1);
    assert.equal(instance.poseRevision, rev1);
    const snap1: Float64Array = p1.slice();

    // Changing a pose input advances poseRevision and updates positions cleanly.
    assert.ok(instance.patch({ values: stateHumanValues({ jawOpen: 0.9 }) }).success);
    assert.ok(instance.poseRevision > rev1);
    const p4: Float64Array = instance.positions();
    const p5: Float64Array = instance.positions();
    assert.equal(p5, p4);
    let maxDiff: number = 0;
    for (let i: number = 0; i < p4.length; ++i)
      maxDiff = Math.max(maxDiff, Math.abs(p4[i]! - snap1[i]!));
    assert.ok(maxDiff > 1e-5, `expected jawOpen update, maxDiff=${maxDiff}`);

    // Reverting jawOpen back to 0.4 must restore snap1 to <= 1e-12 and re-cache.
    assert.ok(instance.patch({ values: stateHumanValues({ jawOpen: 0.4 }) }).success);
    const p6: Float64Array = instance.positions();
    const p7: Float64Array = instance.positions();
    assert.equal(p7, p6);
    for (let i: number = 0; i < p6.length; ++i)
      assert.ok(Math.abs(p6[i]! - snap1[i]!) <= 1e-12);
  } finally {
    instance.dispose();
  }
});

test("inlined eye globe rotation matches quaternion rotateVector under combined flexion and twist", (): void => {
  const prepared: IAutoMovieHumanPreparedSkin = prepareFaceSkin();
  const eye = prepared.eyeMeshes.find((item) => item.name === "eye.globe")!;
  const restBone: IAutoMovieResolvedBone = prepared.restBones.find(({ bone }) => bone === eye.bone)!;
  const instance: IAutoMovieHumanSkinInstance = prepared.instantiate();
  try {
    assert.ok(instance.patch({
      values: stateHumanValues({ rightEye: { flexion: 20, twist: -15 } }),
    }).success);
    const actual: Float64Array = instance.partPositions("eye.globe");
    const posedBone: IAutoMovieResolvedBone = instance.resolvedBones().find(({ bone }) => bone === eye.bone)!;
    const turn = Q.multiply(posedBone.worldRotation, Q.inverse(restBone.worldRotation));
    const local: ArrayLike<number> = eye.mesh.positions;
    for (let v: number = 0; v < local.length; v += 3) {
      const expected = Q.rotateVector(turn, { x: local[v]!, y: local[v + 1]!, z: local[v + 2]! });
      assert.ok(Math.abs(actual[v]! - (posedBone.worldPosition.x + expected.x)) < 1e-12);
      assert.ok(Math.abs(actual[v + 1]! - (posedBone.worldPosition.y + expected.y)) < 1e-12);
      assert.ok(Math.abs(actual[v + 2]! - (posedBone.worldPosition.z + expected.z)) < 1e-12);
    }
  } finally {
    instance.dispose();
  }
});
