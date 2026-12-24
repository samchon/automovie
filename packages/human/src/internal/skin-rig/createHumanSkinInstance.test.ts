import { AutoMovieGeometryImplicitSkinning } from "@automovie/geometry";
import assert from "node:assert/strict";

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
import { compactHumanSkinTargets } from "./compactHumanSkinTargets";
import { prepareHumanSkin } from "./prepareHumanSkin";
import { restoreHumanSkin } from "./restoreHumanSkin";
import { readPreparedMeshBuffers } from "./archive/readPreparedMeshBuffers";
import { viewPreparedMesh } from "./archive/viewPreparedMesh";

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

test("reading a mouth part does not project the whole body", (): void => {
  const prepared: IAutoMovieHumanPreparedSkin = prepareJawSkin();
  let calls: number = 0;
  let workspaces: number = 0;
  const instance: IAutoMovieHumanSkinInstance = createHumanSkinInstance(
    prepared,
    (): AutoMovieGeometryImplicitSkinning.IMeshPlacement => {
      ++workspaces;
      return {
        project(): undefined { ++calls; },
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

test("what a skin does not meet is named for the pose and the parts that were read", (): void => {
  const face: IAutoMovieHumanPreparedSkin = prepareFaceSkin();
  const prepared: IAutoMovieHumanPreparedSkin = {
    ...face, mouthMeshes: [{ ...face.mouthMeshes[0]!, name: "mouth.tongue" }],
  };
  let calls: number = 0;
  const missing = (
    miss: AutoMovieGeometryImplicitSkinning.IMiss,
  ) => (): AutoMovieGeometryImplicitSkinning.IMeshPlacement => ({
    project(): AutoMovieGeometryImplicitSkinning.IMiss | undefined {
      ++calls;
      return instance.poseRevision === 0 ? miss : undefined;
    },
    skin(): never { throw new Error("Both readers need the placed skin."); },
  });
  const instance: IAutoMovieHumanSkinInstance = createHumanSkinInstance(
    prepared,
    missing({ load: 0.25, stretched: false, leaned: false, flat: 0 }),
    missing({ load: 0, stretched: true, leaned: true, flat: 3 }),
  );
  const told = (): string[] => instance.missed().map(({ severity, reason }) => `${severity}: ${reason}`);
  try {
    assert.deepEqual(told(), []);
    assert.equal(calls, 0);
    instance.partPositions("eye.globe");
    assert.deepEqual(told(), []);
    instance.partPositions("mouth.tongue");
    assert.equal(told().length, 1);
    assert.match(told()[0]!, /^warning: .*"mouth\.tongue".*longer.*leans.*3 of its vertices/u);
    instance.positions();
    assert.equal(told().length, 2);
    assert.match(told()[0]!, /^warning: .*"body".*25\.0 percent/u);
    assert.equal(calls, 2);
    // The next pose has read nothing, and then meets all that is asked.
    assert.ok(instance.patch({ expressionWeights: { jawOpen: 1 } }).success);
    assert.deepEqual(told(), []);
    instance.positions();
    instance.partPositions("mouth.tongue");
    assert.equal(calls, 4);
    assert.deepEqual(told(), []);
  } finally {
    instance.dispose();
  }
  assert.throws((): void => { instance.missed(); }, /disposed/);
});

test("a pose is told past its limit where the gate of motion stops it", (): void => {
  const prepared: IAutoMovieHumanPreparedSkin = prepareFaceSkin();
  const instance: IAutoMovieHumanSkinInstance = createHumanSkinInstance(prepared, undefined);
  const admits = (bone: AutoMovieHumanoidBone, flexion: number, abduction: number, twist: number): boolean => {
    const update = instance.applyPose({
      skeleton: prepared.skeleton.id, root: null, joints: [{ bone, flexion, abduction, twist }],
    });
    assert.ok(update.success);
    assert.deepEqual(instance.snapshot().pose.joints, [{ bone, flexion, abduction, twist }]);
    assert.ok((update.warnings ?? []).every(({ reason }) => reason.includes(bone)));
    return !update.warnings;
  };
  try {
    assert.ok(admits("rightLowerLeg", 150, 0, 0));
    // A bent knee turns its shin, a straight one does not turn it outward.
    assert.ok(admits("rightLowerLeg", 90, 0, 5));
    assert.ok(!admits("rightLowerLeg", 0, 0, 5));
    // A locked axis stays at zero.
    assert.ok(!admits("rightLowerLeg", 90, 5, 0));
    assert.ok(!admits("rightLowerArm", 90, 5, 0));
    // The raised humerus may not turn half a revolution about itself.
    assert.ok(!admits("rightUpperArm", 180, 0, 0));
    assert.ok(admits("rightUpperArm", 180, 0, -45));
    // A flexed hip opens wider than a straight one.
    assert.ok(!admits("rightUpperLeg", 0, 55, 0));
    assert.ok(admits("rightUpperLeg", 90, 55, 0));
  } finally {
    instance.dispose();
  }
});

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
  const project: AutoMovieGeometryImplicitSkinning.IProjectContact =
    AutoMovieGeometryImplicitSkinning.prepareContact({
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

test("one expression table serves reconstruction and the final posed body", (): void => {
  const base: IAutoMovieHumanPreparedSkin = prepareHumanSkin(
    createHumanSkinTubeMesh(), createHumanSkinTubeFrames(), {
      ...createHumanSkinTubeFace(), contact: false,
    },
  );
  const source: IAutoMovieMesh = base.bodyMesh;
  const delta: number[] = Array.from(
    source.positions,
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

test("reuses a prebuilt tongue strain operator with live reassigned targets and zero boxing", (): void => {
  const face: ReturnType<typeof createHumanSkinTubeFace> =
    createHumanSkinTubeFace();
  const { tip, tipTop, molars, dorsum }: typeof face.mouth.tongue =
    face.mouth.tongue;
  const base: IAutoMovieHumanPreparedSkin = prepareHumanSkin(
    createHumanSkinTubeMesh(),
    createHumanSkinTubeFrames(),
    {
      ...face,
      contact: false,
      mouthPieces: [
        {
          name: "mouth.tongue",
          positions: [
            tip / 1000, tipTop / 1000, 0,
            molars / 1000, dorsum / 1000, -0.002,
            molars / 1000, dorsum / 1000, 0.002,
          ],
          indices: [0, 1, 2],
        },
      ],
    },
  );
  const tonguePart: IAutoMovieHumanPreparedSkinMouthPart = base.mouthMeshes.find(
    (part: IAutoMovieHumanPreparedSkinMouthPart): boolean =>
      part.name === "mouth.tongue",
  )!;
  const tongue: IAutoMovieMesh = tonguePart.mesh;
  const originalStrain: NonNullable<IAutoMovieMesh["skin"]>["strain"] =
    tongue.skin!.strain;
  let strainReads: number = 0;
  tongue.skin = {
    ...tongue.skin!,
    get strain(): NonNullable<IAutoMovieMesh["skin"]>["strain"] {
      ++strainReads;
      return originalStrain;
    },
  };
  const prebuilt: AutoMovieGeometryImplicitSkinning.IMeshContact =
    AutoMovieGeometryImplicitSkinning.prepareMeshContact(
      viewPreparedMesh(tongue),
      base.restBones,
      base.skeleton.helpers,
    );
  assert.ok(strainReads > 0);
  // Reassign targets after prepareMeshContact, as cold consonant baking does.
  const vertexCount: number =
    readPreparedMeshBuffers(tongue)!.positions!.length / 3;
  tongue.targets = [
    ...(tongue.targets ?? []),
    {
      name: "cheekPuff",
      positions: Array.from(
        { length: 3 * vertexCount },
        (_: unknown, k: number): number => (k % 3 === 1 ? 0.004 : 0),
      ),
      normals: null,
    },
  ];
  compactHumanSkinTargets(tongue.targets);
  const skin: IAutoMovieHumanPreparedSkin = restoreHumanSkin(base, prebuilt);
  const readsAfterRestore: number = strainReads;
  const first: IAutoMovieHumanSkinInstance = skin.instantiate();
  const second: IAutoMovieHumanSkinInstance = skin.instantiate();
  try {
    const neutral: Float64Array = first.partPositions("mouth.tongue").slice();
    for (const weight of [1, 0, 0.5, 1]) {
      assert.ok(first.patch({ expressionWeights: { cheekPuff: weight } }).success);
      assert.ok(second.patch({ expressionWeights: { cheekPuff: 1 - weight } }).success);
      const placedFirst: Float64Array = first.partPositions("mouth.tongue");
      const placedSecond: Float64Array = second.partPositions("mouth.tongue");
      for (let i: number = 1; i < placedFirst.length; i += 3) {
        assert.ok(
          Math.abs(placedFirst[i]! - neutral[i]! - 0.004 * weight) <= 1e-6,
        );
        assert.ok(
          Math.abs(placedSecond[i]! - neutral[i]! - 0.004 * (1 - weight)) <= 1e-6,
        );
      }
    }
    assert.equal(strainReads, readsAfterRestore);
    assert.ok(readPreparedMeshBuffers(tongue)?.positions instanceof Float32Array);
    assert.equal(
      typeof Object.getOwnPropertyDescriptor(tongue, "positions")?.get,
      "function",
    );
  } finally {
    first.dispose();
    second.dispose();
  }
});

test("work-count guard: repeated positions() queries at constant poseRevision reuse cached skin buffers and update on changed patch", (): void => {
  const skin: IAutoMovieHumanPreparedSkin = prepareJawSkin();
  const instance: IAutoMovieHumanSkinInstance = skin.instantiate();
  try {
    assert.ok(instance.patch({ expressionWeights: { jawOpen: 0.4 } }).success);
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
    assert.ok(instance.patch({ expressionWeights: { jawOpen: 0.9 } }).success);
    assert.ok(instance.poseRevision > rev1);
    const p4: Float64Array = instance.positions();
    const p5: Float64Array = instance.positions();
    assert.equal(p5, p4);
    let maxDiff: number = 0;
    for (let i: number = 0; i < p4.length; ++i)
      maxDiff = Math.max(maxDiff, Math.abs(p4[i]! - snap1[i]!));
    assert.ok(maxDiff > 1e-5, `expected jawOpen update, maxDiff=${maxDiff}`);

    // Reverting jawOpen back to 0.4 must restore snap1 to <= 1e-12 and re-cache.
    assert.ok(instance.patch({ expressionWeights: { jawOpen: 0.4 } }).success);
    const p6: Float64Array = instance.positions();
    const p7: Float64Array = instance.positions();
    assert.equal(p7, p6);
    for (let i: number = 0; i < p6.length; ++i)
      assert.ok(Math.abs(p6[i]! - snap1[i]!) <= 1e-12);
  } finally {
    instance.dispose();
  }
});

test("closure-prepare guard: prepareHumanSelfContact.place() reads zero part-mesh fields after preparation", (): void => {
  const base: IAutoMovieHumanPreparedSkin = prepareJawSkin();
  let mouthPartMeshReads: number = 0;
  const wrappedMouthMeshes: IAutoMovieHumanPreparedSkinMouthPart[] =
    base.mouthMeshes.map(
      (part: IAutoMovieHumanPreparedSkinMouthPart): IAutoMovieHumanPreparedSkinMouthPart => {
        const rawMesh: IAutoMovieMesh = part.mesh;
        return {
          name: part.name,
          bone: part.bone,
          material: part.material,
          get mesh(): IAutoMovieMesh {
            ++mouthPartMeshReads;
            return rawMesh;
          },
        };
      },
    );
  const skin: IAutoMovieHumanPreparedSkin = restoreHumanSkin({
    ...base,
    mouthMeshes: wrappedMouthMeshes,
  });
  const contact: IHumanSelfContact = prepareHumanSelfContact(skin);
  const instance: IAutoMovieHumanSkinInstance = skin.instantiate();
  const readsAfterPrepare: number = mouthPartMeshReads;
  assert.ok(readsAfterPrepare > 0);
  try {
    // First place() lazily binds each mouth part once on the new instance.
    assert.ok(instance.patch({ expressionWeights: { jawOpen: 0 } }).success);
    assert.ok(contact.place(instance).length > 0);
    const readsAfterFirstPlace: number = mouthPartMeshReads;
    for (let k: number = 1; k <= 5; ++k) {
      assert.ok(
        instance.patch({ expressionWeights: { jawOpen: k * 0.2 } }).success,
      );
      const placed: Float64Array = contact.place(instance);
      assert.ok(placed.length > 0);
    }
    // Repeated `place(instance)` calls must use precomputed partNames/partLengths with zero part.mesh reads.
    assert.equal(mouthPartMeshReads, readsAfterFirstPlace);
  } finally {
    instance.dispose();
  }
});
