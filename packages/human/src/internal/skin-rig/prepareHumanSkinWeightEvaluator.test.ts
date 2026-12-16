import type {
  AutoMovieSkinJoint,
  AutoMovieVector3Tuple,
  IAutoMovieBone,
  IAutoMovieHumanOralAnatomy,
  IAutoMovieHumanSegmentFrame,
  IAutoMovieHumanSkinWeightBinding,
  IAutoMovieSkinRollHelper,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { humanSegmentFrameMirror } from "../kinematics/segment-frame/humanSegmentFrameMirror";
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

test("joint transitions follow independently resized arms and legs between interleaved reads", (): void => {
  const frames: Map<string, IAutoMovieHumanSegmentFrame> = createHumanSkinTubeFrames();
  const { mouth }: ReturnType<typeof createHumanSkinTubeFace> = createHumanSkinTubeFace();
  const rig: IHumanDerivedSkinRig = deriveHumanSkinSkeleton(
    frames, deriveHumanJawRig(frames.get("eye")!.origin, mouth),
  );
  // Each elbow lies at the end of its own arm segment and the beginning
  // of its forearm. Each ankle is the corresponding lower-leg endpoint.
  // Reflection, changes in reach and alternating readers must preserve
  // the half-weight transition at those joints.
  for (const [elbowY, ankleY] of [[1.17, 0.06], [1.02, 0.105]] as const) {
    const positions: Map<AutoMovieSkinJoint, AutoMovieVector3Tuple> =
      new Map(rig.jointPositions);
    positions.set("rightLowerArm", [0.03, elbowY, 0.3]);
    positions.set("rightFoot", [0, ankleY, 0.125]);
    const evaluate: ReturnType<typeof prepareHumanSkinWeightEvaluator> =
      prepareHumanSkinWeightEvaluator({ ...rig, jointPositions: positions }, mouth);
    for (const sign of [1, -1, 1]) {
      const side: "left" | "right" = sign < 0 ? "left" : "right";
      const arm: IAutoMovieHumanSkinWeightBinding =
        evaluate("arm", [0.03, elbowY, sign * 0.3]);
      const foot: IAutoMovieHumanSkinWeightBinding =
        evaluate("leg", [0, ankleY, sign * 0.125]);
      assert.deepEqual(new Set(arm.joints.slice(0, 2)),
        new Set([`${side}UpperArm`, `${side}LowerArmTwist`]));
      assert.deepEqual(new Set(foot.joints.slice(0, 2)),
        new Set([`${side}LowerLeg`, `${side}Foot`]));
      // Endpoint projection uses identical numerator and denominator.
      // Allow roundoff in the bounded quintic and normalization at unity.
      for (const row of [arm, foot])
        for (const weight of row.weights.slice(0, 2))
          assert.ok(Math.abs(weight - 0.5) <= 16 * Number.EPSILON);
    }
  }
});

test("a collapsed distal segment retains the proximal transition without reading teeth or resampling joints", (): void => {
  const frames: Map<string, IAutoMovieHumanSegmentFrame> = createHumanSkinTubeFrames();
  const { mouth }: ReturnType<typeof createHumanSkinTubeFace> = createHumanSkinTubeFace();
  const rig: IHumanDerivedSkinRig = deriveHumanSkinSkeleton(
    frames, deriveHumanJawRig(frames.get("eye")!.origin, mouth),
  );
  const positions: Map<AutoMovieSkinJoint, AutoMovieVector3Tuple> =
    new Map(rig.jointPositions);
  const pip: AutoMovieVector3Tuple = positions.get("rightIndexIntermediate")!;
  let jointReads: number = 0;
  let teethReads: number = 0;
  positions.set("rightIndexDistal", new Proxy(pip, {
    get(target: AutoMovieVector3Tuple, property: string | symbol): unknown {
      ++jointReads;
      return Reflect.get(target, property);
    },
  }));
  const tracked: IAutoMovieHumanOralAnatomy = {
    ...mouth,
    get teeth(): IAutoMovieHumanOralAnatomy["teeth"] {
      ++teethReads;
      return mouth.teeth;
    },
  };
  const evaluate: ReturnType<typeof prepareHumanSkinWeightEvaluator> =
    prepareHumanSkinWeightEvaluator({ ...rig, jointPositions: positions }, tracked);
  const preparedReads: number = jointReads;
  assert.ok(preparedReads > 0);
  for (const offset of [1, -1, 1]) {
    const finger: IAutoMovieHumanSkinWeightBinding = evaluate("finger.index", pip);
    assert.deepEqual(new Set(finger.joints.slice(0, 2)),
      new Set(["rightIndexProximal", "rightIndexIntermediate"]));
    // With no distal length, its endpoint cannot take a third share.
    // The PIP is at the centre of its transition. Bound rounding from
    // the quintic and the final normalization in units of weight.
    for (const weight of finger.weights.slice(0, 2))
      assert.ok(Math.abs(weight - 0.5) <= 16 * Number.EPSILON);
    const lining: IAutoMovieHumanSkinWeightBinding = evaluate("mouth.sac", [
      mouth.front / 1000, (mouth.contact[0]! + offset) / 1000, 0,
    ]);
    assert.equal(lining.joints[0], offset > 0 ? "head" : "jaw");
  }
  assert.equal(jointReads, preparedReads);
  assert.equal(teethReads, 0);
});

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

  const expectBoundaryCrossover = (
    label: string,
    actual: IAutoMovieHumanSkinWeightBinding,
    jointA: AutoMovieSkinJoint,
    jointB: AutoMovieSkinJoint,
  ): void => {
    assert.equal(actual.weights[2], 0, `${label}: slot 2 weight must be 0`);
    assert.equal(actual.weights[3], 0, `${label}: slot 3 weight must be 0`);
    assert.equal(
      actual.joints[2],
      actual.joints[0],
      `${label}: slot 2 padding must match primary joint`,
    );
    assert.equal(
      actual.joints[3],
      actual.joints[0],
      `${label}: slot 3 padding must match primary joint`,
    );
    const active: AutoMovieSkinJoint[] = [actual.joints[0], actual.joints[1]].sort();
    const expectedPair: AutoMovieSkinJoint[] = [jointA, jointB].sort();
    assert.deepEqual(active, expectedPair, `${label}: active 50/50 joint pair`);
    assert.ok(
      actual.weights[0] >= actual.weights[1],
      `${label}: weights must be non-increasing`,
    );
    assert.ok(
      Math.abs(actual.weights[0] - 0.5) <= 1e-12,
      `${label}: slot 0 got ${actual.weights[0]} vs 0.5`,
    );
    assert.ok(
      Math.abs(actual.weights[1] - 0.5) <= 1e-12,
      `${label}: slot 1 got ${actual.weights[1]} vs 0.5`,
    );
    assert.ok(
      Math.abs(actual.discardedMass) <= 1e-12,
      `${label}: discardedMass got ${actual.discardedMass} vs 0`,
    );
    if (actual.weights[0] === actual.weights[1]) {
      assert.ok(
        actual.joints[0] < actual.joints[1],
        `${label}: exact 0.5 tie must break by UTF-16 code units (${actual.joints[0]} vs ${actual.joints[1]})`,
      );
    } else {
      assert.ok(
        actual.weights[0] - actual.weights[1] <= 1e-14,
        `${label}: FP boundary split exceeds 1e-14 (${actual.weights[0] - actual.weights[1]})`,
      );
    }
  };

  // Digit MCP exact IEEE-754 50/50 tie (at === 0 -> h / (2h) === 0.5 exactly),
  // bracketed PIP ramp values strictly off the boundary, and FP-rounded 50/50
  // crossovers at PIP/DIP/thumb MCP where (1 - (1 - 0.22)) / 0.44 = 0.5 - 2^-54.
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
  const pipBefore: number = smoothstep5Reference((0.95 - (1.0 - 0.22)) / (2 * 0.22));
  expectExact(
    "finger.index proximal of PIP (t = 0.95)",
    evaluate("finger.index", [
      indexP[0] + 0.95 * (indexI[0] - indexP[0]),
      indexP[1] + 0.95 * (indexI[1] - indexP[1]),
      indexP[2] + 0.95 * (indexI[2] - indexP[2]),
    ]),
    [
      "rightIndexProximal",
      "rightIndexIntermediate",
      "rightIndexProximal",
      "rightIndexProximal",
    ],
    [1 - pipBefore, pipBefore, 0, 0],
    0,
  );
  const pipAfter: number = smoothstep5Reference((1.05 - (1.0 - 0.22)) / (2 * 0.22));
  expectExact(
    "finger.index distal of PIP (t = 1.05)",
    evaluate("finger.index", [
      indexP[0] + 1.05 * (indexI[0] - indexP[0]),
      indexP[1] + 1.05 * (indexI[1] - indexP[1]),
      indexP[2] + 1.05 * (indexI[2] - indexP[2]),
    ]),
    [
      "rightIndexIntermediate",
      "rightIndexProximal",
      "rightIndexIntermediate",
      "rightIndexIntermediate",
    ],
    [pipAfter, 1 - pipAfter, 0, 0],
    0,
  );
  expectBoundaryCrossover(
    "finger.index at PIP",
    evaluate("finger.index", indexI),
    "rightIndexProximal",
    "rightIndexIntermediate",
  );
  expectBoundaryCrossover(
    "finger.index at DIP",
    evaluate("finger.index", indexD),
    "rightIndexIntermediate",
    "rightIndexDistal",
  );
  expectBoundaryCrossover(
    "finger.index.mirror at DIP",
    evaluate("finger.index.mirror", [indexD[0], indexD[1], -indexD[2]]),
    "leftIndexIntermediate",
    "leftIndexDistal",
  );
  expectBoundaryCrossover(
    "finger.thumb at MCP",
    evaluate("finger.thumb", thumbP),
    "rightThumbMetacarpal",
    "rightThumbProximal",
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

  // Breast pure axial crossover at u = 0.66 with zero arm bleed (FP-rounded 50/50).
  const pelvis: AutoMovieVector3Tuple = rig.jointPositions.get("hips")!;
  const chest: AutoMovieVector3Tuple = rig.jointPositions.get("chest")!;
  const neck: AutoMovieVector3Tuple = rig.jointPositions.get("neck")!;
  const trunkSpan: number = Math.max(0.1, neck[1] - pelvis[1]);
  expectBoundaryCrossover(
    "breast axial crossover",
    evaluate("breast", [chest[0], pelvis[1] + 0.66 * trunkSpan, 0.09]),
    "chest",
    "upperChest",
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

  // Exact midline (z = 0) on "leg" at ul.t = 0.30 (4-influence twist crossover)
  // and ul.t = 0.32 (non-boundary): both produce 5 nonzero influences with
  // hips discarded. At ul.t = 0.30, predict exact slot order from the
  // independent segment projection and quintic smoothstep split while still
  // enforcing <= 1e-12 around 0.25 and discardedMass = 1 - smoothstep5(8 / 11).
  const upperLeg: AutoMovieVector3Tuple = rig.jointPositions.get("rightUpperLeg")!;
  const abx: number = lowerLeg[0] - upperLeg[0];
  const aby: number = lowerLeg[1] - upperLeg[1];
  const abz: number = lowerLeg[2] - upperLeg[2];
  const abLenSq: number = abx * abx + aby * aby + abz * abz;
  const midlineY30: number = upperLeg[1] + (0.3 * abLenSq + upperLeg[2] * abz) / aby;
  const actualUlT30: number =
    ((midlineY30 - upperLeg[1]) * aby - upperLeg[2] * abz) / abLenSq;
  const actualTwist30: number = smoothstep5Reference(
    (actualUlT30 - (0.3 - 0.35)) / (2 * 0.35),
  );
  const expectedLeg30: number = smoothstep5Reference((0.3 - (0.25 - 0.11)) / 0.22);
  const midlineBinding30: IAutoMovieHumanSkinWeightBinding = evaluate("leg", [
    upperLeg[0],
    midlineY30,
    0,
  ]);
  const wUpper30: number = 0.5 * actualTwist30;
  const wTwist30: number = 0.5 * (1 - actualTwist30);
  assert.ok(
    Math.abs(actualTwist30 - 0.5) <= 1e-14,
    `leg midline ul.t=0.30 twist split drifted beyond 1e-14: ${actualTwist30}`,
  );
  const expectedJoints30: readonly [
    AutoMovieSkinJoint,
    AutoMovieSkinJoint,
    AutoMovieSkinJoint,
    AutoMovieSkinJoint,
  ] =
    wUpper30 === wTwist30
      ? ["leftUpperLeg", "leftUpperLegTwist", "rightUpperLeg", "rightUpperLegTwist"]
      : wUpper30 > wTwist30
        ? ["leftUpperLeg", "rightUpperLeg", "leftUpperLegTwist", "rightUpperLegTwist"]
        : ["leftUpperLegTwist", "rightUpperLegTwist", "leftUpperLeg", "rightUpperLeg"];
  const expectedWeights30: readonly [number, number, number, number] =
    wUpper30 >= wTwist30
      ? [wUpper30, wUpper30, wTwist30, wTwist30]
      : [wTwist30, wTwist30, wUpper30, wUpper30];
  expectExact(
    "leg midline 5-joint truncation at ul.t = 0.30 boundary",
    midlineBinding30,
    expectedJoints30,
    expectedWeights30,
    1 - expectedLeg30,
  );
  for (let k: number = 0; k < 4; ++k)
    assert.ok(
      Math.abs(midlineBinding30.weights[k]! - 0.25) <= 1e-12,
      `leg midline ul.t=0.30 slot ${k} got ${midlineBinding30.weights[k]} vs 0.25`,
    );

  // Non-boundary midline (z = 0) at ul.t = 0.32 keeps two exact bilateral
  // left === right pairs strictly separated while discarding hips
  // (discardedMass = 1 - smoothstep5(9 / 11)).
  const midlineY32: number = upperLeg[1] + (0.32 * abLenSq + upperLeg[2] * abz) / aby;
  const expectedLeg32: number = smoothstep5Reference((0.32 - (0.25 - 0.11)) / 0.22);
  const expectedTwist32: number = smoothstep5Reference(
    (0.32 - (0.3 - 0.35)) / (2 * 0.35),
  );
  expectExact(
    "leg midline 5-joint truncation at ul.t = 0.32",
    evaluate("leg", [upperLeg[0], midlineY32, 0]),
    ["leftUpperLeg", "rightUpperLeg", "leftUpperLegTwist", "rightUpperLegTwist"],
    [
      0.5 * expectedTwist32,
      0.5 * expectedTwist32,
      0.5 * (1 - expectedTwist32),
      0.5 * (1 - expectedTwist32),
    ],
    1 - expectedLeg32,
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

test("independent limb transitions use each measured side, including the mirrored chart", (): void => {
  const frames = createHumanSkinTubeFrames();
  const { mouth } = createHumanSkinTubeFace();
  const left = new Map<string, IAutoMovieHumanSegmentFrame>();
  for (const [key, frame] of frames) left.set(key, humanSegmentFrameMirror(frame));
  const jaw = deriveHumanJawRig(frames.get("eye")!.origin, mouth);
  const reference = deriveHumanSkinSkeleton(frames, jaw);
  const reflected = deriveHumanSkinSkeleton(frames, jaw, undefined, left);
  assert.deepEqual(reflected.skeleton, reference.skeleton);
  assert.deepEqual(reflected.restFrames, reference.restFrames);
  left.set("forearm", { ...left.get("forearm")!, origin: [30, 1170, -300] });
  left.set("foot", { ...left.get("foot")!, origin: [0, 105, -125] });
  left.set("index.middle", { ...left.get("index.middle")!, origin: [205, 900, -445] });
  const rig = deriveHumanSkinSkeleton(frames, jaw, undefined, left);
  assert.notDeepEqual(rig.restFrames.leftLowerArm, reference.restFrames.leftLowerArm);
  assert.deepEqual(rig.restFrames.rightLowerArm, reference.restFrames.rightLowerArm);
  const evaluate = prepareHumanSkinWeightEvaluator(rig, mouth);
  const symmetric = prepareHumanSkinWeightEvaluator(reference, mouth);
  for (const [owner, joint, proximal, distal] of [
    ["arm.mirror", "leftLowerArm", "leftUpperArm", "leftLowerArmTwist"],
    ["leg", "leftFoot", "leftLowerLeg", "leftFoot"],
    ["arm", "rightLowerArm", "rightUpperArm", "rightLowerArmTwist"],
    ["leg", "rightFoot", "rightLowerLeg", "rightFoot"],
  ] as const) {
    const position = rig.jointPositions.get(joint)!;
    const result = evaluate(owner, position);
    assert.deepEqual(new Set(result.joints.slice(0, 2)), new Set([proximal, distal]));
    for (const weight of result.weights.slice(0, 2))
      assert.ok(Math.abs(weight - 0.5) <= 16 * Number.EPSILON);
    if (joint.startsWith("right")) assert.deepEqual(result, symmetric(owner, position));
    else assert.notDeepEqual(result, symmetric(owner, position));
  }
  const tip = rig.jointPositions.get("leftIndexIntermediate")!;
  assert.notDeepEqual(evaluate("finger.index", tip), symmetric("finger.index", tip));
  for (const side of ["left", "right"] as const) {
    const point: AutoMovieVector3Tuple = [0.21, 0.895, side === "left" ? 0.02 : -0.02];
    const crossed = evaluate(`finger.${side}.index`, point);
    for (let i = 0; i < crossed.weights.length; ++i)
      if (crossed.weights[i]! > 0) assert.ok(crossed.joints[i]!.startsWith(side));
  }
  const centre = evaluate("trunk", [0, 1.34, 0]);
  assert.ok(Math.abs(centre.weights.reduce((sum, w) => sum + w, 0) - 1) < 1e-12);
  assert.deepEqual(evaluate("trunk", [0, 1.34, 0]), centre);
  left.delete("index.middle");
  assert.throws(() => deriveHumanSkinSkeleton(frames, jaw, undefined, left), /index\.middle/u);
});
