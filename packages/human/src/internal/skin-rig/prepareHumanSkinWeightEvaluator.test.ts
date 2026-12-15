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

test("zero-allocation slot weight kernel matches evaluator within 1e-12 across owners and bilateral mirrors", (): void => {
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
