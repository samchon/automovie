import type {
  AutoMovieSkinJoint,
  AutoMovieVector3Tuple,
  IAutoMovieBone,
  IAutoMovieHumanSegmentFrame,
  IAutoMovieHumanSkinWeightBinding,
  IAutoMovieSkinRollHelper,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { createHumanSkinTubeFace } from "../test/skin-rig/createHumanSkinTubeFace";
import { createHumanSkinTubeFrames } from "../test/skin-rig/createHumanSkinTubeFrames";
import type { IHumanDerivedSkinRig } from "./IHumanDerivedSkinRig";
import type { IHumanSkinSlotTables } from "./IHumanSkinSlotTables";
import type { IHumanSkinWeightKernel } from "./IHumanSkinWeightKernel";
import { deriveHumanJawRig } from "./deriveHumanJawRig";
import { deriveHumanSkinSkeleton } from "./deriveHumanSkinSkeleton";
import { packHumanSkinTop4Weights } from "./packHumanSkinTop4Weights";
import { prepareHumanSkinSlotTables } from "./prepareHumanSkinSlotTables";
import { prepareHumanSkinWeightEvaluator } from "./prepareHumanSkinWeightEvaluator";
import { prepareHumanSkinWeightKernel } from "./prepareHumanSkinWeightKernel";
import { swapSkinJointSide } from "./swapSkinJointSide";

test("menton-inion skull-base ramp keeps medial trapezius free of head weight and anterior chin fully on head", (): void => {
  const frames: Map<string, IAutoMovieHumanSegmentFrame> =
    createHumanSkinTubeFrames();
  const face = createHumanSkinTubeFace();
  const rig: IHumanDerivedSkinRig = deriveHumanSkinSkeleton(
    frames,
    deriveHumanJawRig(frames.get("eye")!.origin, face.mouth),
  );
  const evaluate = prepareHumanSkinWeightEvaluator(rig, face.mouth);
  const neck = rig.jointPositions.get("neck")!;
  const head = rig.jointPositions.get("head")!;
  const neckSpan: number = Math.max(0.05, head[1] - neck[1]);
  const headWeightOf = (b: IAutoMovieHumanSkinWeightBinding): number => {
    let total: number = 0;
    for (let k: number = 0; k < 4; ++k)
      if (b.joints[k] === "head" || b.joints[k] === "jaw")
        total += b.weights[k]!;
    return total;
  };

  // Medial trapezius at vNeck = 0.25 (x aligned with head axis): strictly 0 head weight.
  const trapezius: number = headWeightOf(
    evaluate("trunk", [head[0], neck[1] + 0.25 * neckSpan, 0.075]),
  );
  assert.equal(trapezius, 0, `expected 0 head weight on trapezius, got ${trapezius}`);

  // Upper lateral neck at vNeck = 0.60 (x aligned with head axis): ~50% head crossover.
  const midNeck: number = headWeightOf(
    evaluate("trunk", [head[0], neck[1] + 0.6 * neckSpan, 0.05]),
  );
  assert.ok(
    Math.abs(midNeck - 0.5) < 0.05,
    `expected ~0.5 head weight at upper lateral neck, got ${midNeck}`,
  );

  // Anterior chin (menton: +70 mm anterior of OC-C2, at ~0.53 * neckSpan): 100% head/jaw (0 neck drag).
  const chin: number = headWeightOf(
    evaluate("trunk", [head[0] + 0.07, neck[1] + 0.53 * neckSpan, 0]),
  );
  assert.ok(
    chin > 0.999,
    `expected full head/jaw weight (>0.999) at anterior chin, got ${chin}`,
  );
});

function smoothstep5Reference(t: number): number {
  const u: number = t < 0 ? 0 : t > 1 ? 1 : t;
  return u * u * u * (u * (u * 6 - 15) + 10);
}

test("analytic expectations anchor representative owners, midline split, reflected pairs and discarded mass", (): void => {
  const frames: Map<string, IAutoMovieHumanSegmentFrame> =
    createHumanSkinTubeFrames();
  const face = createHumanSkinTubeFace();
  const rig: IHumanDerivedSkinRig = deriveHumanSkinSkeleton(
    frames,
    deriveHumanJawRig(frames.get("eye")!.origin, face.mouth),
  );
  const evaluate = prepareHumanSkinWeightEvaluator(rig, face.mouth);

  const expectExact = (
    label: string,
    actual: IAutoMovieHumanSkinWeightBinding,
    expectedJoints: readonly [
      AutoMovieSkinJoint,
      AutoMovieSkinJoint,
      AutoMovieSkinJoint,
      AutoMovieSkinJoint,
    ],
    expectedWeights: readonly [number, number, number, number],
    expectedDiscarded: number,
  ): void => {
    assert.deepEqual(actual.joints, expectedJoints, `${label}: joints`);
    for (let k: number = 0; k < 4; ++k)
      assert.ok(
        Math.abs(actual.weights[k]! - expectedWeights[k]!) <= 1e-12,
        `${label}: slot ${k} got ${actual.weights[k]} vs ${expectedWeights[k]}`,
      );
    assert.ok(
      Math.abs(actual.discardedMass - expectedDiscarded) <= 1e-12,
      `${label}: discardedMass got ${actual.discardedMass} vs ${expectedDiscarded}`,
    );
  };

  // Rigid cranial/ocular owners and mirrors.
  expectExact(
    "eye.globe",
    evaluate("eye.globe", [0.09, 1.58, 0.032]),
    ["rightEye", "rightEye", "rightEye", "rightEye"],
    [1, 0, 0, 0],
    0,
  );
  expectExact(
    "eye.globe.mirror",
    evaluate("eye.globe.mirror", [0.09, 1.58, -0.032]),
    ["leftEye", "leftEye", "leftEye", "leftEye"],
    [1, 0, 0, 0],
    0,
  );
  expectExact(
    "auricle",
    evaluate("auricle", [0, 1.55, 0.075]),
    ["head", "head", "head", "head"],
    [1, 0, 0, 0],
    0,
  );
  expectExact(
    "auricle.mirror",
    evaluate("auricle.mirror", [0, 1.55, -0.075]),
    ["head", "head", "head", "head"],
    [1, 0, 0, 0],
    0,
  );

  // Digit MCP/PIP/DIP exact 50/50 crossovers and mirrored digit.
  const indexP: AutoMovieVector3Tuple = rig.jointPositions.get("rightIndexProximal")!;
  const indexI: AutoMovieVector3Tuple = rig.jointPositions.get("rightIndexIntermediate")!;
  const indexD: AutoMovieVector3Tuple = rig.jointPositions.get("rightIndexDistal")!;
  const thumbP: AutoMovieVector3Tuple = rig.jointPositions.get("rightThumbProximal")!;
  expectExact(
    "finger.index at MCP",
    evaluate("finger.index", indexP),
    ["rightHand", "rightIndexProximal", "rightHand", "rightHand"],
    [0.5, 0.5, 0, 0],
    0,
  );
  expectExact(
    "finger.index at PIP",
    evaluate("finger.index", indexI),
    ["rightIndexIntermediate", "rightIndexProximal", "rightIndexIntermediate", "rightIndexIntermediate"],
    [0.5, 0.5, 0, 0],
    0,
  );
  expectExact(
    "finger.index at DIP",
    evaluate("finger.index", indexD),
    ["rightIndexDistal", "rightIndexIntermediate", "rightIndexDistal", "rightIndexDistal"],
    [0.5, 0.5, 0, 0],
    0,
  );
  expectExact(
    "finger.index.mirror at DIP",
    evaluate("finger.index.mirror", [indexD[0], indexD[1], -indexD[2]]),
    ["leftIndexDistal", "leftIndexIntermediate", "leftIndexDistal", "leftIndexDistal"],
    [0.5, 0.5, 0, 0],
    0,
  );
  expectExact(
    "finger.thumb at MCP",
    evaluate("finger.thumb", thumbP),
    ["rightThumbMetacarpal", "rightThumbProximal", "rightThumbMetacarpal", "rightThumbMetacarpal"],
    [0.5, 0.5, 0, 0],
    0,
  );

  // Hand wrist crossover and mid-forearm boundary.
  const lowerArm: AutoMovieVector3Tuple = rig.jointPositions.get("rightLowerArm")!;
  const hand: AutoMovieVector3Tuple = rig.jointPositions.get("rightHand")!;
  expectExact(
    "hand proximal of wrist",
    evaluate("hand", [
      0.5 * (lowerArm[0] + hand[0]),
      0.5 * (lowerArm[1] + hand[1]),
      0.5 * (lowerArm[2] + hand[2]),
    ]),
    ["rightLowerArm", "rightLowerArm", "rightLowerArm", "rightLowerArm"],
    [1, 0, 0, 0],
    0,
  );
  const atWristRight: IAutoMovieHumanSkinWeightBinding = evaluate("hand", hand);
  const atWristLeft: IAutoMovieHumanSkinWeightBinding = evaluate("hand.mirror", [
    hand[0],
    hand[1],
    -hand[2],
  ]);
  const weightOf = (
    binding: IAutoMovieHumanSkinWeightBinding,
    joint: AutoMovieSkinJoint,
  ): number => {
    let sum: number = 0;
    for (let k: number = 0; k < 4; ++k)
      if (binding.joints[k] === joint) sum += binding.weights[k]!;
    return sum;
  };
  assert.ok(Math.abs(weightOf(atWristRight, "rightLowerArm") - 0.5) <= 1e-12);
  assert.ok(Math.abs(weightOf(atWristLeft, "leftLowerArm") - 0.5) <= 1e-12);

  // Foot ball crossover and mirrored foot.
  const toes: AutoMovieVector3Tuple = rig.jointPositions.get("rightToes")!;
  expectExact(
    "foot at ball",
    evaluate("foot", toes),
    ["rightFoot", "rightToes", "rightFoot", "rightFoot"],
    [0.5, 0.5, 0, 0],
    0,
  );
  expectExact(
    "foot.mirror at ball",
    evaluate("foot.mirror", [toes[0], toes[1], -toes[2]]),
    ["leftFoot", "leftToes", "leftFoot", "leftFoot"],
    [0.5, 0.5, 0, 0],
    0,
  );

  // Breast pure axial crossover at u = 0.66 with zero arm bleed.
  const pelvis: AutoMovieVector3Tuple = rig.jointPositions.get("hips")!;
  const chest: AutoMovieVector3Tuple = rig.jointPositions.get("chest")!;
  const neck: AutoMovieVector3Tuple = rig.jointPositions.get("neck")!;
  const trunkSpan: number = Math.max(0.1, neck[1] - pelvis[1]);
  expectExact(
    "breast axial crossover",
    evaluate("breast", [chest[0], pelvis[1] + 0.66 * trunkSpan, 0.09]),
    ["chest", "upperChest", "chest", "chest"],
    [0.5, 0.5, 0, 0],
    0,
  );

  // Distal arm shaft exact twist ramp and mirrored arm.
  const upperArm: AutoMovieVector3Tuple = rig.jointPositions.get("rightUpperArm")!;
  const midHumerus: AutoMovieVector3Tuple = [
    0.5 * (upperArm[0] + lowerArm[0]),
    0.5 * (upperArm[1] + lowerArm[1]),
    0.5 * (upperArm[2] + lowerArm[2]),
  ];
  const uaTwistDistal: number = smoothstep5Reference((0.5 - (0.22 - 0.3)) / 0.6);
  expectExact(
    "arm mid-humerus",
    evaluate("arm", midHumerus),
    ["rightUpperArm", "rightUpperArmTwist", "rightUpperArm", "rightUpperArm"],
    [uaTwistDistal, 1 - uaTwistDistal, 0, 0],
    0,
  );
  expectExact(
    "arm.mirror mid-humerus",
    evaluate("arm.mirror", [midHumerus[0], midHumerus[1], -midHumerus[2]]),
    ["leftUpperArm", "leftUpperArmTwist", "leftUpperArm", "leftUpperArm"],
    [uaTwistDistal, 1 - uaTwistDistal, 0, 0],
    0,
  );

  // Distal leg shaft and mirrored leg.
  const lowerLeg: AutoMovieVector3Tuple = rig.jointPositions.get("rightLowerLeg")!;
  const foot: AutoMovieVector3Tuple = rig.jointPositions.get("rightFoot")!;
  const midShin: AutoMovieVector3Tuple = [
    0.5 * (lowerLeg[0] + foot[0]),
    0.5 * (lowerLeg[1] + foot[1]),
    0.5 * (lowerLeg[2] + foot[2]),
  ];
  expectExact(
    "leg mid-shin",
    evaluate("leg", midShin),
    ["rightLowerLeg", "rightLowerLeg", "rightLowerLeg", "rightLowerLeg"],
    [1, 0, 0, 0],
    0,
  );
  expectExact(
    "leg.mirror mid-shin",
    evaluate("leg.mirror", [midShin[0], midShin[1], -midShin[2]]),
    ["leftLowerLeg", "leftLowerLeg", "leftLowerLeg", "leftLowerLeg"],
    [1, 0, 0, 0],
    0,
  );

  // Mouth lining above (maxilla -> head) and below (mandible -> jaw) occlusal plane.
  const mouthX: number = face.mouth.front / 1000;
  const mouthContactY: number = face.mouth.contact[0]! / 1000;
  expectExact(
    "mouth.sac above occlusal plane",
    evaluate("mouth.sac", [mouthX, mouthContactY + 0.015, 0]),
    ["head", "head", "head", "head"],
    [1, 0, 0, 0],
    0,
  );
  expectExact(
    "mouth.sac below occlusal plane",
    evaluate("mouth.sac", [mouthX, mouthContactY - 0.015, 0]),
    ["jaw", "jaw", "jaw", "jaw"],
    [1, 0, 0, 0],
    0,
  );

  // Exact midline (z = 0) on "leg" at ul.t = 0.30 produces 5 nonzero influences
  // (4 symmetric leg weights + hips), anchoring bilateral 50/50 split, code-unit
  // tie order and nonzero discardedMass = 1 - smoothstep5(8 / 11).
  const upperLeg: AutoMovieVector3Tuple = rig.jointPositions.get("rightUpperLeg")!;
  const abx: number = lowerLeg[0] - upperLeg[0];
  const aby: number = lowerLeg[1] - upperLeg[1];
  const abz: number = lowerLeg[2] - upperLeg[2];
  const abLenSq: number = abx * abx + aby * aby + abz * abz;
  const midlineY: number = upperLeg[1] + (0.3 * abLenSq + upperLeg[2] * abz) / aby;
  const expectedLeg: number = smoothstep5Reference((0.3 - (0.25 - 0.11)) / 0.22);
  expectExact(
    "leg midline 5-joint truncation",
    evaluate("leg", [upperLeg[0], midlineY, 0]),
    ["leftUpperLeg", "leftUpperLegTwist", "rightUpperLeg", "rightUpperLegTwist"],
    [0.25, 0.25, 0.25, 0.25],
    1 - expectedLeg,
  );
});

test("palette-remapped slot kernel matches single-point evaluator across owners and bilateral mirrors", (): void => {
  const frames: Map<string, IAutoMovieHumanSegmentFrame> =
    createHumanSkinTubeFrames();
  const face = createHumanSkinTubeFace();
  const rig: IHumanDerivedSkinRig = deriveHumanSkinSkeleton(
    frames,
    deriveHumanJawRig(frames.get("eye")!.origin, face.mouth),
  );
  const evaluate = prepareHumanSkinWeightEvaluator(rig, face.mouth);
  const kernel: IHumanSkinWeightKernel = prepareHumanSkinWeightKernel(
    rig,
    face.mouth,
  );
  const palette: AutoMovieSkinJoint[] = [
    ...rig.skeleton.bones.map((bone: IAutoMovieBone): AutoMovieSkinJoint => bone.bone),
    ...rig.rollHelpers.map(
      (helper: IAutoMovieSkinRollHelper): AutoMovieSkinJoint => helper.name,
    ),
  ];
  const paletteIndex: Map<AutoMovieSkinJoint, number> = new Map(
    palette.map((j: AutoMovieSkinJoint, i: number): [AutoMovieSkinJoint, number] => [j, i]),
  );
  const tables: IHumanSkinSlotTables = prepareHumanSkinSlotTables(
    palette,
    paletteIndex,
    "hips",
  );
  const directSlot: Int32Array = new Int32Array(kernel.canonicalJoints.length);
  const reflectedSlot: Int32Array = new Int32Array(kernel.canonicalJoints.length);
  for (let i: number = 0; i < kernel.canonicalJoints.length; ++i) {
    const joint: AutoMovieSkinJoint = kernel.canonicalJoints[i]!;
    directSlot[i] = paletteIndex.get(joint)!;
    reflectedSlot[i] = paletteIndex.get(swapSkinJointSide(joint))!;
  }
  const accumulated: Float64Array = new Float64Array(palette.length);
  const used: Int32Array = new Int32Array(palette.length);
  const entrySlots: Int32Array = new Int32Array(palette.length);
  const entryWeights: Float64Array = new Float64Array(palette.length);
  const outBones: number[] = [0, 0, 0, 0];
  const outWeights: number[] = [0, 0, 0, 0];

  const probes: readonly [string, AutoMovieVector3Tuple][] = [
    ["eye.globe", [0.09, 1.58, 0.032]],
    ["eye.globe.mirror", [0.09, 1.58, -0.032]],
    ["auricle", [0.0, 1.55, 0.075]],
    ["finger.thumb", rig.jointPositions.get("rightThumbProximal")!],
    ["finger.index", rig.jointPositions.get("rightIndexIntermediate")!],
    ["finger.middle", rig.jointPositions.get("rightMiddleProximal")!],
    ["finger.ring", rig.jointPositions.get("rightRingDistal")!],
    ["finger.little", rig.jointPositions.get("rightLittleProximal")!],
    ["hand", rig.jointPositions.get("rightHand")!],
    ["hand.mirror", rig.jointPositions.get("leftHand")!],
    ["foot", rig.jointPositions.get("rightFoot")!],
    ["breast", [0.1, 1.25, 0.09]],
    ["root.arm", [0.02, 1.34, 0.16]],
    ["arm", rig.jointPositions.get("rightLowerArm")!],
    ["arm.mirror", rig.jointPositions.get("leftLowerArm")!],
    ["band.leg", [0.04, 0.88, 0.11]],
    ["leg", rig.jointPositions.get("rightLowerLeg")!],
    ["trunk", [0.05, 1.3, 0.14]],
    ["trunk", [0.05, 1.3, -0.14]],
    ["trunk", [0.08, 1.25, 0]],
    ["mouth.sac", [0.07, 1.49, 0.01]],
  ];
  for (const [owner, point] of probes) {
    const expected: IAutoMovieHumanSkinWeightBinding = evaluate(owner, point);
    const code: number = kernel.classifyOwner(owner);
    const usedCount: number = kernel.evaluateIntoSlots(
      code,
      point[0],
      point[1],
      point[2],
      directSlot,
      reflectedSlot,
      accumulated,
      used,
    );
    const discarded: number = packHumanSkinTop4Weights(
      accumulated,
      used,
      usedCount,
      tables,
      entrySlots,
      entryWeights,
      outBones,
      outWeights,
      0,
    );
    assert.deepEqual(
      outBones.map((slot: number): AutoMovieSkinJoint => palette[slot]!),
      expected.joints,
      `joint mismatch for ${owner}`,
    );
    for (let k: number = 0; k < 4; ++k)
      assert.ok(
        Math.abs(outWeights[k]! - expected.weights[k]!) <= 1e-12,
        `weight mismatch for ${owner} slot ${k}`,
      );
    assert.ok(Math.abs(discarded - expected.discardedMass) <= 1e-12);
  }
  // Bilateral mirror symmetry check on trunk/arm.
  const rightArm: IAutoMovieHumanSkinWeightBinding = evaluate("arm", [0.04, 1.1, 0.29]);
  const leftArm: IAutoMovieHumanSkinWeightBinding = evaluate("arm.mirror", [0.04, 1.1, -0.29]);
  assert.deepEqual(
    leftArm.joints.map(swapSkinJointSide),
    rightArm.joints,
  );
  for (let k: number = 0; k < 4; ++k)
    assert.ok(Math.abs(leftArm.weights[k]! - rightArm.weights[k]!) <= 1e-12);
});
