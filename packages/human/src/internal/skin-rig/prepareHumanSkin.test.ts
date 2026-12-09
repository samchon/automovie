import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { AutoMovieEngineModelValidation } from "@automovie/engine";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieConstructionRealization,
  IAutoMovieHumanSegmentFrame,
  IAutoMoviePose,
} from "@automovie/interface";

import { prepareHumanSkin } from "./prepareHumanSkin";

const ID_AXES: [
  AutoMovieVector3Tuple,
  AutoMovieVector3Tuple,
  AutoMovieVector3Tuple,
] = [
  [1, 0, 0],
  [0, 1, 0],
  [0, 0, 1],
];

/** Build a synthetic, closed-form anatomical frame map (millimetres) scaled by `scale`. */
function syntheticFrames(
  scale: number = 1,
): Map<string, IAutoMovieHumanSegmentFrame> {
  const s = (x: number, y: number, z: number): IAutoMovieHumanSegmentFrame => ({
    origin: [x * scale, y * scale, z * scale],
    axes: [
      [...ID_AXES[0]],
      [...ID_AXES[1]],
      [...ID_AXES[2]],
    ],
  });
  const m = new Map<string, IAutoMovieHumanSegmentFrame>([
    ["pelvis", s(0, 900, 0)],
    ["thorax", s(0, 1400, 0)],
    ["head", s(0, 1550, 0)],
    ["eye", s(80, 1580, 32)],
    ["humerus", s(0, 1340, 150)],
    ["forearm", s(0, 1100, 290)],
    ["hand", s(120, 960, 410)],
    ["thumb.metacarpal", s(145, 950, 405)],
    ["thumb.proximal", s(175, 935, 405)],
    ["thumb.distal", s(195, 920, 405)],
    ["index.proximal", s(185, 925, 440)],
    ["index.middle", s(210, 895, 448)],
    ["index.distal", s(225, 875, 450)],
    ["middle.proximal", s(170, 920, 452)],
    ["middle.middle", s(195, 885, 460)],
    ["middle.distal", s(210, 862, 462)],
    ["ring.proximal", s(155, 912, 450)],
    ["ring.middle", s(172, 880, 458)],
    ["ring.distal", s(185, 855, 460)],
    ["pinky.proximal", s(142, 902, 444)],
    ["pinky.middle", s(152, 878, 450)],
    ["pinky.distal", s(160, 860, 452)],
    ["femur", s(0, 900, 95)],
    ["tibia", s(0, 470, 110)],
    ["foot", s(0, 75, 125)],
    ["bigtoe.proximal", s(140, 20, 125)],
    ["bigtoe.distal", s(170, 16, 132)],
    ["indextoe.proximal", s(135, 20, 148)],
    ["indextoe.distal", s(162, 16, 155)],
    ["middletoe.proximal", s(130, 20, 164)],
    ["middletoe.distal", s(152, 14, 170)],
    ["ringtoe.proximal", s(122, 18, 177)],
    ["ringtoe.distal", s(142, 14, 184)],
    ["littletoe.proximal", s(112, 15, 190)],
    ["littletoe.distal", s(128, 12, 194)],
  ]);
  return m;
}

/**
 * Build a synthetic closed-form multi-owner mesh with bilateral mirrors,
 * cross-owner seam duplicates at every major junction, and distinct upper/lower
 * lip vertices.
 */
function syntheticMesh(
  scale: number = 1,
): Pick<
  IAutoMovieConstructionRealization.IMesh,
  "positions" | "indices" | "coordinates" | "owners"
> {
  const owners: string[] = [
    "trunk",
    "arm",
    "arm.mirror",
    "hand",
    "hand.mirror",
    "finger.index",
    "finger.index.mirror",
    "leg",
    "leg.mirror",
    "foot",
    "foot.mirror",
    "auricle",
    "auricle.mirror",
  ];
  const ownerId = (name: string): number => owners.indexOf(name);
  const positions: number[] = [];
  const coordinates: number[] = [];
  const indices: number[] = [];

  function addVert(
    owner: string,
    x: number,
    y: number,
    z: number,
    a: number,
    b: number,
  ): number {
    const idx: number = positions.length / 3;
    positions.push(x * scale, y * scale, z * scale);
    coordinates.push(ownerId(owner), a, b);
    return idx;
  }

  function addTri(a: number, b: number, c: number): void {
    indices.push(a, b, c);
  }

  // Bilateral armscye seam duplicates: trunk (v0) and arm (v1) share exact position.
  const shTrunkL = addVert("trunk", 0.04, 1.34, 0.14, 440, 0);
  const shArmL = addVert("arm", 0.04, 1.34, 0.14, 0, 0);
  const elArmL = addVert("arm", 0.04, 1.1, 0.29, 250, 0);
  const wrArmL = addVert("arm", 0.12, 0.96, 0.41, 430, 0);
  const wrHandL = addVert("hand", 0.12, 0.96, 0.41, 0, 0);
  const idxWebHandL = addVert("hand", 0.185, 0.925, 0.44, 100, 0);
  const idxWebDigL = addVert("finger.index", 0.185, 0.925, 0.44, 0, 0);
  const idxTipL = addVert("finger.index", 0.23, 0.87, 0.45, 80, 0);

  // Exact right-side mirrors
  const shTrunkR = addVert("trunk", 0.04, 1.34, -0.14, 440, Math.PI);
  const shArmR = addVert("arm.mirror", 0.04, 1.34, -0.14, 0, 0);
  const elArmR = addVert("arm.mirror", 0.04, 1.1, -0.29, 250, 0);
  const wrArmR = addVert("arm.mirror", 0.12, 0.96, -0.41, 430, 0);
  const wrHandR = addVert("hand.mirror", 0.12, 0.96, -0.41, 0, 0);
  const idxWebHandR = addVert("hand.mirror", 0.185, 0.925, -0.44, 100, 0);
  const idxWebDigR = addVert("finger.index.mirror", 0.185, 0.925, -0.44, 0, 0);
  const idxTipR = addVert("finger.index.mirror", 0.23, 0.87, -0.45, 80, 0);

  // Hip, knee and ankle seam duplicates (left & right)
  const hipTrunkL = addVert("trunk", 0.05, 0.88, 0.1, 0, 0);
  const hipLegL = addVert("leg", 0.05, 0.88, 0.1, 0, 0);
  const kneeLegL = addVert("leg", 0.05, 0.47, 0.11, 430, 0);
  const ankLegL = addVert("leg", 0.04, 0.075, 0.125, 830, 0);
  const ankFootL = addVert("foot", 0.04, 0.075, 0.125, 0, 0);
  const toeFootL = addVert("foot", 0.18, 0.02, 0.13, 180, 0);

  const hipTrunkR = addVert("trunk", 0.05, 0.88, -0.1, 0, Math.PI);
  const hipLegR = addVert("leg.mirror", 0.05, 0.88, -0.1, 0, 0);
  const kneeLegR = addVert("leg.mirror", 0.05, 0.47, -0.11, 430, 0);
  const ankLegR = addVert("leg.mirror", 0.04, 0.075, -0.125, 830, 0);
  const ankFootR = addVert("foot.mirror", 0.04, 0.075, -0.125, 0, 0);
  const toeFootR = addVert("foot.mirror", 0.18, 0.02, -0.13, 180, 0);

  // Upper lip and lower lip vertices touching across the oral fissure (mouthY = 1.509)
  const upperLip = addVert("trunk", 0.1, 1.515, 0, 615, 0);
  const lowerLip = addVert("trunk", 0.1, 1.501, 0, 601, 0);
  const chin = addVert("trunk", 0.095, 1.47, 0, 570, 0);
  const earL = addVert("auricle", 0.0, 1.55, 0.075, 5, 0);
  const earR = addVert("auricle.mirror", 0.0, 1.55, -0.075, 5, 0);

  // Valid non-degenerate triangles
  addTri(shTrunkL, shArmL, elArmL);
  addTri(elArmL, wrArmL, wrHandL);
  addTri(idxWebHandL, idxWebDigL, idxTipL);
  addTri(shTrunkR, shArmR, elArmR);
  addTri(elArmR, wrArmR, wrHandR);
  addTri(idxWebHandR, idxWebDigR, idxTipR);
  addTri(hipTrunkL, hipLegL, kneeLegL);
  addTri(kneeLegL, ankLegL, ankFootL);
  addTri(ankFootL, toeFootL, hipLegL);
  addTri(hipTrunkR, hipLegR, kneeLegR);
  addTri(kneeLegR, ankLegR, ankFootR);
  addTri(ankFootR, toeFootR, hipLegR);
  addTri(upperLip, lowerLip, chin);
  addTri(upperLip, earL, earR);

  return { positions, indices, coordinates, owners };
}

describe("prepareHumanSkin universal anatomical invariants", (): void => {
  test("derives all 55 humanoid bones + 6 roll helpers and passes model admission", (): void => {
    const prepared = prepareHumanSkin(syntheticMesh(1), syntheticFrames(1), {
      revision: "synth-v1",
      eyePieces: [
        {
          name: "eye.globe",
          positions: [0.08, 1.58, 0.032, 0.09, 1.58, 0.032, 0.08, 1.59, 0.032],
          indices: [0, 1, 2],
        },
        {
          name: "eye.globe.mirror",
          positions: [0.08, 1.58, -0.032, 0.09, 1.58, -0.032, 0.08, 1.59, -0.032],
          indices: [0, 1, 2],
        },
      ],
    });
    assert.equal(prepared.skeleton.bones.length, 55);
    assert.equal(prepared.bodyMesh.skin!.rollHelpers!.length, 6);
    assert.equal(prepared.bodyMesh.skin!.joints.length, 61);
    assert.equal(prepared.eyeMeshes.length, 2);
    assert.equal(prepared.eyeMeshes[0]!.bone, "rightEye");
    assert.equal(prepared.eyeMeshes[1]!.bone, "leftEye");

    // Passes full engine model validation (including skin weights, roll helpers, and driven targets).
    const validation = AutoMovieEngineModelValidation.validateModel({
      model: prepared.model,
    });
    assert.equal(
      validation.success,
      true,
      `model validation failed: ${JSON.stringify(validation)}`,
    );
  });

  test("zero pose reproduces exact rest mesh and mirrored poses preserve exact bilateral symmetry", (): void => {
    const prepared = prepareHumanSkin(syntheticMesh(1), syntheticFrames(1));
    const inst = prepared.instantiate();
    const restOut = inst.positions();
    for (let i: number = 0; i < restOut.length; ++i) {
      assert.ok(
        Math.abs(restOut[i]! - prepared.bodyMesh.positions[i]!) < 1e-12,
        `zero pose drift at scalar ${i}`,
      );
    }

    // Apply symmetric bilateral pose across arms, elbows, hips, knees, ankles and fingers.
    const symPose: IAutoMoviePose = {
      skeleton: prepared.skeleton.id,
      root: null,
      joints: [
        { bone: "leftUpperArm", flexion: 60, abduction: 80, twist: 40 },
        { bone: "rightUpperArm", flexion: 60, abduction: 80, twist: 40 },
        { bone: "leftLowerArm", flexion: 95, abduction: 0, twist: 50 },
        { bone: "rightLowerArm", flexion: 95, abduction: 0, twist: 50 },
        { bone: "leftUpperLeg", flexion: 75, abduction: 30, twist: -20 },
        { bone: "rightUpperLeg", flexion: 75, abduction: 30, twist: -20 },
        { bone: "leftLowerLeg", flexion: 100, abduction: 0, twist: 0 },
        { bone: "rightLowerLeg", flexion: 100, abduction: 0, twist: 0 },
        { bone: "leftIndexProximal", flexion: 70, abduction: 0, twist: 0 },
        { bone: "rightIndexProximal", flexion: 70, abduction: 0, twist: 0 },
      ],
    };
    const res = inst.applyPose(symPose);
    assert.equal(res.success, true);
    const posed = inst.positions();

    // Paired left/right vertex indices in syntheticMesh: (0,8), (1,9), (2,10), (3,11), (4,12), (5,13), (6,14), (7,15),
    // (16,22), (17,23), (18,24), (19,25), (20,26), (21,27), (31,32).
    const mirrorPairs: readonly [number, number][] = [
      [0, 8],
      [1, 9],
      [2, 10],
      [3, 11],
      [4, 12],
      [5, 13],
      [6, 14],
      [7, 15],
      [16, 22],
      [17, 23],
      [18, 24],
      [19, 25],
      [20, 26],
      [21, 27],
      [31, 32],
    ];
    for (const [l, r] of mirrorPairs) {
      assert.ok(Math.abs(posed[3 * l]! - posed[3 * r]!) < 1e-10, `mirror X pair (${l},${r})`);
      assert.ok(Math.abs(posed[3 * l + 1]! - posed[3 * r + 1]!) < 1e-10, `mirror Y pair (${l},${r})`);
      assert.ok(Math.abs(posed[3 * l + 2]! + posed[3 * r + 2]!) < 1e-10, `mirror Z pair (${l},${r})`);
    }

    // Seam duplicates stay 0.000 mm apart under extreme pose.
    const seamPairs: readonly [number, number][] = [
      [0, 1], // left shoulder
      [3, 4], // left wrist
      [5, 6], // left index web
      [8, 9], // right shoulder
      [11, 12], // right wrist
      [13, 14], // right index web
      [16, 17], // left hip
      [19, 20], // left ankle
      [22, 23], // right hip
      [25, 26], // right ankle
    ];
    for (const [a, b] of seamPairs) {
      const gap = Math.hypot(
        posed[3 * a]! - posed[3 * b]!,
        posed[3 * a + 1]! - posed[3 * b + 1]!,
        posed[3 * a + 2]! - posed[3 * b + 2]!,
      );
      assert.ok(gap < 1e-12, `seam pair (${a},${b}) split by ${gap} m`);
    }

    // Return to neutral restores exact rest coordinates.
    assert.equal(
      inst.applyPose({ skeleton: prepared.skeleton.id, root: null, joints: [] }).success,
      true,
    );
    const restored = inst.positions();
    for (let i: number = 0; i < restored.length; ++i) {
      assert.ok(Math.abs(restored[i]! - prepared.bodyMesh.positions[i]!) < 1e-12);
    }
  });

  test("upper lip and lower lip keep distinct weights and separate when jaw opens", (): void => {
    const prepared = prepareHumanSkin(syntheticMesh(1), syntheticFrames(1));
    const inst = prepared.instantiate();
    // vertex 28 = upperLip, vertex 29 = lowerLip, vertex 30 = chin
    const restPos = Float64Array.from(inst.positions());
    const res = inst.applyPose({
      skeleton: prepared.skeleton.id,
      root: null,
      joints: [{ bone: "jaw", flexion: 30, abduction: 0, twist: 0 }],
    });
    assert.equal(res.success, true);
    const openPos = inst.positions();
    const upperMove = Math.hypot(
      openPos[28 * 3]! - restPos[28 * 3]!,
      openPos[28 * 3 + 1]! - restPos[28 * 3 + 1]!,
      openPos[28 * 3 + 2]! - restPos[28 * 3 + 2]!,
    );
    const lowerDrop = restPos[29 * 3 + 1]! - openPos[29 * 3 + 1]!;
    assert.ok(upperMove < 1e-6, `upper lip must stay on head, moved ${upperMove} m`);
    assert.ok(lowerDrop > 0.015, `lower lip must drop with jaw, dropped ${lowerDrop} m`);
  });

  test("two interleaved instances pose independently with atomic rollback, disposal and zero warm regen", (): void => {
    const prepared = prepareHumanSkin(syntheticMesh(1.12), syntheticFrames(1.12));
    const a = prepared.instantiate();
    const b = prepared.instantiate();

    const snapA0 = a.snapshot();
    assert.equal(
      a.applyPose({
        skeleton: prepared.skeleton.id,
        root: null,
        joints: [{ bone: "leftUpperArm", flexion: 80, abduction: 30, twist: 0 }],
      }).success,
      true,
    );
    assert.equal(
      b.applyPose({
        skeleton: prepared.skeleton.id,
        root: null,
        joints: [{ bone: "rightUpperLeg", flexion: 90, abduction: 0, twist: 0 }],
      }).success,
      true,
    );

    const posA = Float64Array.from(a.positions());
    const posB = Float64Array.from(b.positions());
    // Left elbow (vertex 10, on mirrored -Z left side) moved on A, unchanged on B.
    const diffElbow = Math.hypot(
      posA[30]! - posB[30]!,
      posA[31]! - posB[31]!,
      posA[32]! - posB[32]!,
    );
    assert.ok(diffElbow > 0.1, "instances A and B must differ");

    // Refused updates preserve prior revision and state atomically.
    const revBefore = a.poseRevision;
    const badRom = a.applyPose({
      skeleton: prepared.skeleton.id,
      root: null,
      joints: [{ bone: "leftLowerLeg", flexion: 300, abduction: 0, twist: 0 }],
    });
    assert.equal(badRom.success, false);
    assert.equal(a.poseRevision, revBefore);

    const badPatch = a.patch({
      expressionWeights: { left_elbow_flexion_corrective: 0.5 },
    });
    assert.equal(badPatch.success, false);
    assert.equal(a.poseRevision, revBefore);

    // Zero warm anatomy generations or bind preparations across all updates.
    assert.equal(a.stats.anatomyGenerations, 0);
    assert.equal(a.stats.bindPreparations, 0);
    assert.equal(b.stats.anatomyGenerations, 0);
    assert.equal(b.stats.bindPreparations, 0);

    // Restore snapshot brings A back to neutral.
    assert.equal(a.restore(snapA0).success, true);
    const restoredA = a.positions();
    for (let i: number = 0; i < restoredA.length; ++i)
      assert.ok(Math.abs(restoredA[i]! - prepared.bodyMesh.positions[i]!) < 1e-12);

    // Material-coordinate skinPoint matches vertex position on B.
    const skinnedPt = b.skinPoint(prepared.coordinates[24]!, {
      x: prepared.bodyMesh.positions[24 * 3]!,
      y: prepared.bodyMesh.positions[24 * 3 + 1]!,
      z: prepared.bodyMesh.positions[24 * 3 + 2]!,
    });
    assert.ok(
      Math.hypot(skinnedPt.x - posB[24 * 3]!, skinnedPt.y - posB[24 * 3 + 1]!, skinnedPt.z - posB[24 * 3 + 2]!) < 0.02,
    );

    // Disposal blocks subsequent reads and updates on A without affecting B.
    a.dispose();
    assert.equal(a.disposed, true);
    assert.throws(() => a.positions(), /disposed/);
    assert.equal(a.applyPose(snapA0.pose).success, false);
    assert.equal(b.disposed, false);
    assert.equal(b.positions().length, prepared.bodyMesh.positions.length);
    b.dispose();
  });
});
