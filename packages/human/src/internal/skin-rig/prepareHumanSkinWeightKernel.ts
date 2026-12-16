import type {
  AutoMovieSkinJoint,
  AutoMovieVector3Tuple,
  IAutoMovieHumanOralAnatomy,
} from "@automovie/interface";

import { HUMAN_MOUTH_LINING_OWNERS } from "./HUMAN_MOUTH_LINING_OWNERS";
import type { IHumanDerivedSkinRig } from "./IHumanDerivedSkinRig";
import type { IHumanSkinWeightKernel } from "./IHumanSkinWeightKernel";
import { prepareHumanOcclusalHeight } from "./prepareHumanOcclusalHeight";
import { prepareHumanSkinProjection } from "./prepareHumanSkinProjection";
import { smoothstep5 } from "./smoothstep5";
import { swapSkinJointSide } from "./swapSkinJointSide";

const J_HIPS: number = 0;
const J_SPINE: number = 1;
const J_CHEST: number = 2;
const J_UPPER_CHEST: number = 3;
const J_NECK: number = 4;
const J_HEAD: number = 5;
const J_JAW: number = 6;
const J_FIRST_SIDED: number = 7;
const J_RIGHT_EYE: number = 7;
const J_RIGHT_SHOULDER: number = 8;
const J_RIGHT_UPPER_ARM_TWIST: number = 9;
const J_RIGHT_UPPER_ARM: number = 10;
const J_RIGHT_LOWER_ARM_TWIST: number = 11;
const J_RIGHT_LOWER_ARM: number = 12;
const J_RIGHT_HAND: number = 13;
const J_RIGHT_UPPER_LEG_TWIST: number = 14;
const J_RIGHT_UPPER_LEG: number = 15;
const J_RIGHT_LOWER_LEG: number = 16;
const J_RIGHT_FOOT: number = 17;
const J_RIGHT_TOES: number = 18;
const J_RIGHT_THUMB_MC: number = 19;
const J_RIGHT_THUMB_P: number = 20;
const J_RIGHT_THUMB_D: number = 21;
const J_RIGHT_INDEX_P: number = 22;
const J_RIGHT_INDEX_I: number = 23;
const J_RIGHT_INDEX_D: number = 24;
const J_RIGHT_MIDDLE_P: number = 25;
const J_RIGHT_MIDDLE_I: number = 26;
const J_RIGHT_MIDDLE_D: number = 27;
const J_RIGHT_RING_P: number = 28;
const J_RIGHT_RING_I: number = 29;
const J_RIGHT_RING_D: number = 30;
const J_RIGHT_LITTLE_P: number = 31;
const J_RIGHT_LITTLE_I: number = 32;
const J_RIGHT_LITTLE_D: number = 33;

const CANONICAL_JOINTS: readonly AutoMovieSkinJoint[] = [
  "hips",
  "spine",
  "chest",
  "upperChest",
  "neck",
  "head",
  "jaw",
  "rightEye",
  "rightShoulder",
  "rightUpperArmTwist",
  "rightUpperArm",
  "rightLowerArmTwist",
  "rightLowerArm",
  "rightHand",
  "rightUpperLegTwist",
  "rightUpperLeg",
  "rightLowerLeg",
  "rightFoot",
  "rightToes",
  "rightThumbMetacarpal",
  "rightThumbProximal",
  "rightThumbDistal",
  "rightIndexProximal",
  "rightIndexIntermediate",
  "rightIndexDistal",
  "rightMiddleProximal",
  "rightMiddleIntermediate",
  "rightMiddleDistal",
  "rightRingProximal",
  "rightRingIntermediate",
  "rightRingDistal",
  "rightLittleProximal",
  "rightLittleIntermediate",
  "rightLittleDistal",
];

const KIND_EYE_GLOBE: number = 0;
const KIND_RIGID_HEAD: number = 1;
const KIND_DIGIT_THUMB: number = 2;
const KIND_DIGIT_INDEX: number = 3;
const KIND_DIGIT_MIDDLE: number = 4;
const KIND_DIGIT_RING: number = 5;
const KIND_DIGIT_LITTLE: number = 6;
const KIND_HAND: number = 7;
const KIND_FOOT: number = 8;
const KIND_BREAST: number = 9;
const KIND_ARM_COLLAR: number = 10;
const KIND_ARM: number = 11;
const KIND_LEG_COLLAR: number = 12;
const KIND_LEG: number = 13;
const KIND_TRUNK_LINING: number = 14;
const KIND_TRUNK: number = 15;

const DIGIT_SLOTS: readonly (readonly [number, number, number])[] = [
  [J_RIGHT_THUMB_MC, J_RIGHT_THUMB_P, J_RIGHT_THUMB_D],
  [J_RIGHT_INDEX_P, J_RIGHT_INDEX_I, J_RIGHT_INDEX_D],
  [J_RIGHT_MIDDLE_P, J_RIGHT_MIDDLE_I, J_RIGHT_MIDDLE_D],
  [J_RIGHT_RING_P, J_RIGHT_RING_I, J_RIGHT_RING_D],
  [J_RIGHT_LITTLE_P, J_RIGHT_LITTLE_I, J_RIGHT_LITTLE_D],
];

/**
 * Prepare a zero-allocation canonical `+Z` skin-weight kernel calibrated to
 * MPFB2 CC0 `weights.default.json` on HM08 (`mpfb2@d9648f3`, `LICENSE.md`
 * section C).
 *
 * Precomputes joint coordinates, trunk/limb scales, digit segment endpoints
 * and owner category codes so evaluating tens of thousands of surface vertices
 * allocates zero maps, tuples or projection objects while reproducing the
 * analytic ramp laws bit for bit.
 */
export function prepareHumanSkinWeightKernel(
  rig: IHumanDerivedSkinRig,
  mouth: IAutoMovieHumanOralAnatomy,
): IHumanSkinWeightKernel {
  // The analytic weights only use the side of the occlusal plane.
  // The harmonic lining pass owns tooth attachment and gum clearance.
  const height: ReturnType<typeof prepareHumanOcclusalHeight> =
    prepareHumanOcclusalHeight(mouth);
  const right = prepareCanonicalSide(
    (joint: AutoMovieSkinJoint): AutoMovieVector3Tuple => rig.jointPositions.get(joint)!,
    height,
  );
  const left = rig.bilateral
    ? prepareCanonicalSide((joint: AutoMovieSkinJoint): AutoMovieVector3Tuple => {
        const point: AutoMovieVector3Tuple = rig.jointPositions.get(swapSkinJointSide(joint))!;
        return [point[0], point[1], -point[2]];
      }, height)
    : right;

  return {
    canonicalJoints: CANONICAL_JOINTS,
    classifyOwner: (owner: string): number => classifyOwner(owner, rig.bilateral === true),
    evaluateIntoSlots(
      ownerCode: number,
      px: number,
      py: number,
      pz: number,
      directSlot: Int32Array,
      reflectedSlot: Int32Array,
      outAccum: Float64Array,
      outUsed: Int32Array,
    ): number {
      const declared: number = ownerCode & 3;
      const kind: number = ownerCode >>> 2;
      const midline: boolean = declared === 0 && Math.abs(pz) <= 1e-6;
      const isLeft: boolean = declared === 1 || (declared === 0 && !midline && pz < 0);
      const side = isLeft ? left : right;
      const { rightAccum, rightUsed } = side;
      const rightCount: number = side.evaluate(kind, px, py, isLeft ? -pz : pz);

      let outCount: number = 0;
      if (midline && right !== left) {
        // Each projection contributes half. Axial joints share their output
        // slots, even when the two limb ramps reach them at different rates.
        const leftCount: number = left.evaluate(kind, px, py, -pz);
        for (let pass: number = 0; pass < 2; ++pass) {
          const source = pass === 0 ? right : left;
          const table: Int32Array = pass === 0 ? directSlot : reflectedSlot;
          const count: number = pass === 0 ? rightCount : leftCount;
          for (let i: number = 0; i < count; ++i) {
            const s: number = source.rightUsed[i]!;
            const weight: number = 0.5 * source.rightAccum[s]!;
            source.rightAccum[s] = 0;
            if (weight > 1e-9) {
              const dst: number = table[s]!;
              if (outAccum[dst] === 0) outUsed[outCount++] = dst;
              outAccum[dst] = outAccum[dst]! + weight;
            }
          }
        }
        return outCount;
      }
      if (midline) {
        for (let i: number = 0; i < rightCount; ++i) {
          const s: number = rightUsed[i]!;
          const w: number = rightAccum[s]!;
          rightAccum[s] = 0;
          if (s < J_FIRST_SIDED) {
            if (w > 1e-9) {
              const dst: number = directSlot[s]!;
              if (outAccum[dst] === 0) outUsed[outCount++] = dst;
              outAccum[dst] = outAccum[dst]! + w;
            }
          } else {
            const half: number = 0.5 * w;
            if (half > 1e-9) {
              const dSlot: number = directSlot[s]!;
              if (outAccum[dSlot] === 0) outUsed[outCount++] = dSlot;
              outAccum[dSlot] = outAccum[dSlot]! + half;
              const rSlot: number = reflectedSlot[s]!;
              if (outAccum[rSlot] === 0) outUsed[outCount++] = rSlot;
              outAccum[rSlot] = outAccum[rSlot]! + half;
            }
          }
        }
        return outCount;
      }

      const table: Int32Array = isLeft ? reflectedSlot : directSlot;
      for (let i: number = 0; i < rightCount; ++i) {
        const s: number = rightUsed[i]!;
        const w: number = rightAccum[s]!;
        rightAccum[s] = 0;
        if (w > 1e-9) {
          const dst: number = table[s]!;
          if (outAccum[dst] === 0) outUsed[outCount++] = dst;
          outAccum[dst] = outAccum[dst]! + w;
        }
      }
      return outCount;
    },
  };
}

/** Project one anatomical side into +Z once for all of its skin samples. */
function prepareCanonicalSide(
  pos: (joint: AutoMovieSkinJoint) => AutoMovieVector3Tuple,
  height: ReturnType<typeof prepareHumanOcclusalHeight>,
) {
  const pelvis: AutoMovieVector3Tuple = pos("hips");
  const chest: AutoMovieVector3Tuple = pos("chest");
  const neck: AutoMovieVector3Tuple = pos("neck");
  const head: AutoMovieVector3Tuple = pos("head");
  const upperArm: AutoMovieVector3Tuple = pos("rightUpperArm");
  const lowerArm: AutoMovieVector3Tuple = pos("rightLowerArm");
  const hand: AutoMovieVector3Tuple = pos("rightHand");
  const upperLeg: AutoMovieVector3Tuple = pos("rightUpperLeg");
  const lowerLeg: AutoMovieVector3Tuple = pos("rightLowerLeg");
  const foot: AutoMovieVector3Tuple = pos("rightFoot");
  const toes: AutoMovieVector3Tuple = pos("rightToes");

  const trunkSpan: number = Math.max(0.1, neck[1] - pelvis[1]);
  const neckSpan: number = Math.max(0.05, head[1] - neck[1]);
  const humerusLen: number = Math.max(
    0.1,
    Math.hypot(
      lowerArm[0] - upperArm[0],
      lowerArm[1] - upperArm[1],
      lowerArm[2] - upperArm[2],
    ),
  );
  const forearmLen: number = Math.max(
    0.1,
    Math.hypot(
      hand[0] - lowerArm[0],
      hand[1] - lowerArm[1],
      hand[2] - lowerArm[2],
    ),
  );
  const femurLen: number = Math.max(
    0.1,
    Math.hypot(
      lowerLeg[0] - upperLeg[0],
      lowerLeg[1] - upperLeg[1],
      lowerLeg[2] - upperLeg[2],
    ),
  );
  const tibiaLen: number = Math.max(
    0.1,
    Math.hypot(
      foot[0] - lowerLeg[0],
      foot[1] - lowerLeg[1],
      foot[2] - lowerLeg[2],
    ),
  );
  const chestRadius: number = Math.max(0.08, 0.92 * Math.abs(upperArm[2]));
  const armRadius: number = Math.max(0.032, 0.19 * humerusLen);
  const armScale: number = humerusLen / 0.27;
  const trunkBot: AutoMovieVector3Tuple = [
    chest[0],
    chest[1] - 0.18 * trunkSpan,
    0,
  ];
  const projectArm: ReturnType<typeof prepareHumanSkinProjection> =
    prepareHumanSkinProjection(upperArm, lowerArm);
  const projectForearm: ReturnType<typeof prepareHumanSkinProjection> =
    prepareHumanSkinProjection(lowerArm, hand);
  const projectTrunk: ReturnType<typeof prepareHumanSkinProjection> =
    prepareHumanSkinProjection(trunkBot, neck);
  const projectThigh: ReturnType<typeof prepareHumanSkinProjection> =
    prepareHumanSkinProjection(upperLeg, lowerLeg);
  const projectShin: ReturnType<typeof prepareHumanSkinProjection> =
    prepareHumanSkinProjection(lowerLeg, foot);
  const proximal: ReturnType<typeof prepareHumanSkinProjection>[] = [];
  const distal: ReturnType<typeof prepareHumanSkinProjection>[] = [];
  for (const [s0, s1, s2] of DIGIT_SLOTS) {
    const middle: AutoMovieVector3Tuple = pos(CANONICAL_JOINTS[s1]!);
    proximal.push(prepareHumanSkinProjection(pos(CANONICAL_JOINTS[s0]!), middle));
    distal.push(prepareHumanSkinProjection(middle, pos(CANONICAL_JOINTS[s2]!)));
  }

  // Reusable per-call scratch buffers (safe for synchronous single-thread evaluation).
  const rightAccum: Float64Array = new Float64Array(CANONICAL_JOINTS.length);
  const rightUsed: Int32Array = new Int32Array(CANONICAL_JOINTS.length);
  let rightCount: number = 0;
  const distance: Float64Array = new Float64Array(1);
  // A positive shoulder pull always computes both axial fractions before
  // the arm distribution. No other branch writes those fractions.
  let armFraction: number = 0;
  let forearmFraction: number = 0;
  const digitPullSlots: Int32Array = new Int32Array(5);
  const digitPullVals: Float64Array = new Float64Array(5);

  function addRight(slot: number, w: number): void {
    if (w <= 1e-9) return;
    if (rightAccum[slot] === 0) rightUsed[rightCount++] = slot;
    rightAccum[slot] = rightAccum[slot]! + w;
  }

  function addAxialWeights(
    px: number,
    py: number,
    pz: number,
    scale: number,
    isLining: boolean,
  ): void {
    if (scale <= 1e-9) return;
    const u: number = (py - pelvis[1]) / trunkSpan;
    const rSpine: number = ramp(u, 0.02, 0.14);
    const rChest: number = ramp(u, 0.28, 0.18);
    const rUpperChest: number = ramp(u, 0.66, 0.18);
    const rNeck: number = ramp(u, 0.96, 0.12);
    const ySkull: number = py + 0.6 * (px - head[0]);
    const vNeck: number = (ySkull - neck[1]) / neckSpan;
    const rHead: number = ramp(vNeck, 0.6, 0.3);

    const wHips: number = 1 - rSpine;
    const wSpine: number = rSpine * (1 - rChest);
    const wChest: number = rChest * (1 - rUpperChest);
    const wUpperChest: number = rUpperChest * (1 - rNeck);
    const wNeck: number = rNeck * (1 - rHead);
    const wHeadTotal: number = rNeck * rHead;

    addRight(J_HIPS, scale * wHips);
    addRight(J_SPINE, scale * wSpine);
    addRight(J_CHEST, scale * wChest);
    addRight(J_UPPER_CHEST, scale * wUpperChest);
    addRight(J_NECK, scale * wNeck);

    if (wHeadTotal <= 1e-9) return;
    let share: number = 0;
    if (isLining) {
      const rise: number = py * 1000 - height(px * 1000, Math.abs(pz * 1000));
      share = rise >= 0 ? 0 : 1;
    }
    addRight(J_HEAD, scale * wHeadTotal * (1 - share));
    addRight(J_JAW, scale * wHeadTotal * share);
  }

  function shoulderGirdleShare(py: number, pz: number): number {
    const lat: number = ramp(pz, upperArm[2] * 0.48, upperArm[2] * 0.28);
    const aboveBottom: number = ramp(
      py - (upperArm[1] - 0.1 * humerusLen),
      0,
      0.1 * humerusLen,
    );
    const belowNeck: number = 1 - ramp(py - (neck[1] + 0.025), 0, 0.04);
    return lat * aboveBottom * belowNeck * 0.72;
  }

  function shoulderArmShare(px: number, py: number, pz: number): number {
    armFraction = projectArm(px, py, pz, distance);
    const upperDistance: number = distance[0]!;
    forearmFraction = projectForearm(px, py, pz, distance);
    const dArm: number = Math.min(upperDistance, distance[0]!);
    projectTrunk(px, py, pz, distance);
    const dTrunk: number = distance[0]!;

    const dy: number = py - upperArm[1];
    const dz: number = pz - upperArm[2];

    const topFrac: number = ramp(dy, 0.0, 0.045);
    const dz50: number = -0.015 * armScale + 1.05 * Math.max(0, -dy);
    const dzHalf: number = (0.028 + 0.028 * topFrac) * armScale;
    const ringShare: number = ramp(dz, dz50, dzHalf);

    const aboveAxilla: number = ramp(
      dy - -0.22 * humerusLen,
      0,
      0.075 * humerusLen,
    );
    const normalizedMargin: number =
      dTrunk / chestRadius - dArm / armRadius;
    const distalArmGate: number = ramp(normalizedMargin, 0.15, 0.45);
    const verticalGate: number = Math.max(aboveAxilla, distalArmGate);

    const belowCrown: number = 1 - ramp(py - (neck[1] + 0.04), 0, 0.04);
    return ringShare * verticalGate * belowCrown;
  }

  function addArmWeights(
    py: number,
    pz: number,
    armShare: number,
  ): void {
    if (armShare <= 1e-9) return;
    const uaT: number = armFraction;
    const laT: number = forearmFraction;

    const dz: number = pz - upperArm[2];
    const pastDeltoid: number = ramp(dz, 0.005, 0.048);
    const clavShare: number =
      (1 - pastDeltoid) *
      ramp(py - (upperArm[1] - 0.04 * humerusLen), 0, 0.08 * humerusLen) *
      0.55;
    const distalArmShare: number = Math.max(0, 1 - clavShare);
    addRight(J_RIGHT_SHOULDER, armShare * clavShare);

    const elbowSigned: number = (uaT - 1) * humerusLen;
    const pastElbow: number = ramp(elbowSigned, 0, 0.15 * humerusLen);

    const uaTwistDistal: number = ramp(uaT, 0.22, 0.3);
    const wUaTotal: number = distalArmShare * (1 - pastElbow);
    addRight(
      J_RIGHT_UPPER_ARM_TWIST,
      armShare * wUaTotal * (1 - uaTwistDistal),
    );
    addRight(J_RIGHT_UPPER_ARM, armShare * wUaTotal * uaTwistDistal);
    if (pastElbow === 0) return;

    const wristSigned: number = (laT - 1) * forearmLen;
    const pastWrist: number = ramp(wristSigned, 0, 0.12 * forearmLen);
    const laTwistDistal: number = ramp(laT, 0.5, 0.45);
    const wLaTotal: number = distalArmShare * pastElbow * (1 - pastWrist);
    addRight(
      J_RIGHT_LOWER_ARM_TWIST,
      armShare * wLaTotal * (1 - laTwistDistal),
    );
    addRight(J_RIGHT_LOWER_ARM, armShare * wLaTotal * laTwistDistal);

    addRight(
      J_RIGHT_HAND,
      armShare * distalArmShare * pastElbow * pastWrist,
    );
  }

  function hipLegShare(px: number, py: number, pz: number): number {
    const lat: number = clamp((pz - upperLeg[2]) / (0.16 * femurLen), -1, 1);
    const ap: number = clamp((px - upperLeg[0]) / (0.18 * femurLen), -1, 1);
    const dy50: number =
      femurLen *
      (0.005 +
        0.048 * Math.max(0, lat) -
        0.095 * Math.max(0, -lat) +
        0.012 * Math.max(0, ap) -
        0.055 * Math.max(0, -ap));
    const dy: number = py - upperLeg[1];
    const vertLeg: number = ramp(dy50 - dy, 0, 0.21 * femurLen);
    const offRaphe: number = ramp(pz, 0.022, 0.02);
    return vertLeg * offRaphe;
  }

  function addLegWeights(
    px: number,
    py: number,
    pz: number,
    legShare: number,
    ulT: number,
  ): void {
    if (legShare <= 1e-9) return;
    const apKnee: number = ramp(px - lowerLeg[0], 0, 0.035);
    const kneeCenter: number = (0.045 + 0.03 * apKnee) * femurLen;
    const kneeHalf: number = (0.135 + 0.015 * apKnee) * femurLen;
    const kneeSigned: number = (ulT - 1) * femurLen;
    const pastKnee: number = ramp(kneeSigned, kneeCenter, kneeHalf);

    const ulTwistDistal: number = ramp(ulT, 0.3, 0.35);
    const wUlTotal: number = 1 - pastKnee;
    addRight(
      J_RIGHT_UPPER_LEG_TWIST,
      legShare * wUlTotal * (1 - ulTwistDistal),
    );
    addRight(J_RIGHT_UPPER_LEG, legShare * wUlTotal * ulTwistDistal);
    if (pastKnee === 0) return;

    const llT: number = projectShin(px, py, pz);
    const ankleSigned: number = (llT - 1) * tibiaLen;
    const pastAnkle: number = ramp(ankleSigned, 0, 0.1 * tibiaLen);
    const wLl: number = pastKnee * (1 - pastAnkle);
    addRight(J_RIGHT_LOWER_LEG, legShare * wLl);
    if (pastAnkle === 0) return;

    const pastBall: number = ramp(px - toes[0], 0, 0.018);
    const wFootTotal: number = pastKnee * pastAnkle;
    addRight(J_RIGHT_FOOT, legShare * wFootTotal * (1 - pastBall));
    addRight(J_RIGHT_TOES, legShare * wFootTotal * pastBall);
  }

  function addDigitWeights(
    px: number,
    py: number,
    pz: number,
    digitIndex: number,
  ): void {
    const slots: readonly [number, number, number] = DIGIT_SLOTS[digitIndex]!;
    const base: number = proximal[digitIndex]!(px, py, pz);
    const pastMcp: number = ramp(base, 0.0, 0.24);
    const pastPip: number = ramp(base, 1.0, 0.22);
    addRight(J_RIGHT_HAND, 1 - pastMcp);
    addRight(slots[0], pastMcp * (1 - pastPip));
    if (pastPip === 0) return;
    const pastDip: number = ramp(distal[digitIndex]!(px, py, pz), 1.0, 0.22);
    addRight(slots[1], pastMcp * pastPip * (1 - pastDip));
    addRight(slots[2], pastMcp * pastPip * pastDip);
  }

  function evaluateCanonicalRight(
    kind: number,
    px: number,
    py: number,
    pz: number,
  ): void {
    rightCount = 0;
    if (kind === KIND_EYE_GLOBE) {
      addRight(J_RIGHT_EYE, 1);
      return;
    }
    if (kind === KIND_RIGID_HEAD) {
      addRight(J_HEAD, 1);
      return;
    }
    if (kind >= KIND_DIGIT_THUMB && kind <= KIND_DIGIT_LITTLE) {
      addDigitWeights(px, py, pz, kind - KIND_DIGIT_THUMB);
      return;
    }
    if (kind === KIND_HAND) {
      const wristSigned: number = (projectForearm(px, py, pz) - 1) * forearmLen;
      const handShare: number = ramp(wristSigned, 0, 0.12 * forearmLen);
      if (handShare < 1) addRight(J_RIGHT_LOWER_ARM, 1 - handShare);
      if (handShare === 0) return;
      let digitTotal: number = 0;
      let digitCount: number = 0;
      for (let d: number = 0; d < 5; ++d) {
        const fraction: number = proximal[d]!(px, py, pz, distance);
        const pull: number =
          ramp(fraction, 0.0, 0.25) * (1 - ramp(distance[0]!, 0.015, 0.012));
        if (pull > 1e-6) {
          digitPullSlots[digitCount] = DIGIT_SLOTS[d]![0];
          digitPullVals[digitCount] = pull;
          ++digitCount;
          digitTotal += pull;
        }
      }
      if (digitTotal > 1e-6) {
        const clamped: number = Math.min(1, digitTotal);
        addRight(J_RIGHT_HAND, handShare * (1 - clamped));
        for (let i: number = 0; i < digitCount; ++i)
          addRight(
            digitPullSlots[i]!,
            handShare * clamped * (digitPullVals[i]! / digitTotal),
          );
      } else {
        addRight(J_RIGHT_HAND, handShare);
      }
      return;
    }
    if (kind === KIND_FOOT) {
      addLegWeights(px, py, pz, 1, projectThigh(px, py, pz));
      return;
    }
    if (kind === KIND_BREAST) {
      addAxialWeights(px, py, pz, 1, false);
      return;
    }
    if (kind === KIND_ARM_COLLAR || kind === KIND_ARM) {
      const share: number = shoulderArmShare(px, py, pz);
      const alongArm: number =
        kind === KIND_ARM_COLLAR ? 0 : ramp(armFraction, 0.06, 0.14);
      const effectiveArm: number = Math.max(share, alongArm);
      const trunkRem: number = 1 - effectiveArm;
      const girdle: number = trunkRem * shoulderGirdleShare(py, pz);
      addAxialWeights(px, py, pz, trunkRem - girdle, false);
      addRight(J_RIGHT_SHOULDER, girdle);
      addArmWeights(py, pz, effectiveArm);
      return;
    }
    if (kind === KIND_LEG_COLLAR || kind === KIND_LEG) {
      const share: number = hipLegShare(px, py, pz);
      const fraction: number = projectThigh(px, py, pz);
      const alongLeg: number =
        kind === KIND_LEG_COLLAR
          ? ramp(fraction, 0.42, 0.16)
          : ramp(fraction, 0.25, 0.11);
      const effectiveLeg: number = Math.max(share, alongLeg);
      addAxialWeights(px, py, pz, 1 - effectiveLeg, false);
      addLegWeights(px, py, pz, effectiveLeg, fraction);
      return;
    }
    const armPull: number =
      py > upperArm[1] - 0.42 * humerusLen && py < neck[1] + 0.08
        ? shoulderArmShare(px, py, pz)
        : 0;
    const legPull: number =
      py < upperLeg[1] + 0.32 * femurLen ? hipLegShare(px, py, pz) : 0;
    const totalPull: number = armPull + legPull;
    const limbSum: number = Math.min(1, totalPull);
    const armW: number =
      totalPull > 1e-9 ? (limbSum * armPull) / totalPull : 0;
    const legW: number =
      totalPull > 1e-9 ? (limbSum * legPull) / totalPull : 0;
    const trunkRem: number = 1 - limbSum;
    const girdle: number =
      py > upperArm[1] - 0.3 * humerusLen && py < neck[1] + 0.08
        ? trunkRem * shoulderGirdleShare(py, pz)
        : 0;
    addAxialWeights(
      px,
      py,
      pz,
      trunkRem - girdle,
      kind === KIND_TRUNK_LINING,
    );
    addRight(J_RIGHT_SHOULDER, girdle);
    addArmWeights(py, pz, armW);
    if (legW > 1e-9)
      addLegWeights(px, py, pz, legW, projectThigh(px, py, pz));
  }

  return {
    rightAccum,
    rightUsed,
    evaluate(kind: number, px: number, py: number, pz: number): number {
      evaluateCanonicalRight(kind, px, py, pz);
      return rightCount;
    },
  };
}

/** Two low bits carry side provenance. Unlabelled charts use world Z. */
function classifyOwner(owner: string, bilateral: boolean): number {
  const isMirror: boolean = owner.endsWith(".mirror");
  const baseOwner: string = isMirror ? owner.slice(0, -7) : owner;
  const low: string = baseOwner.toLowerCase();
  let kind: number;
  if (low.includes("eye.globe")) kind = KIND_EYE_GLOBE;
  else if (
    low.includes("auricle") ||
    low.includes("nose") ||
    low.includes("nostril") ||
    low.includes("eyelid") ||
    low.includes("eye.pocket")
  )
    kind = KIND_RIGID_HEAD;
  else if (low.includes("thumb")) kind = KIND_DIGIT_THUMB;
  else if (low.includes("index") && !low.includes("toe"))
    kind = KIND_DIGIT_INDEX;
  else if (low.includes("middle") && !low.includes("toe"))
    kind = KIND_DIGIT_MIDDLE;
  else if (low.includes("ring") && !low.includes("toe"))
    kind = KIND_DIGIT_RING;
  else if (
    (low.includes("pinky") || low.includes("little")) &&
    !low.includes("toe")
  )
    kind = KIND_DIGIT_LITTLE;
  else if (low.includes("hand") || low.includes("palm")) kind = KIND_HAND;
  else if (low.includes("foot") || low.includes("toe")) kind = KIND_FOOT;
  else if (low.includes("breast")) kind = KIND_BREAST;
  else if (
    low.includes("arm") ||
    low.includes("humerus") ||
    low.includes("forearm")
  )
    kind =
      low.includes("root.") || low.includes("join.") || low.includes("band.")
        ? KIND_ARM_COLLAR
        : KIND_ARM;
  else if (
    low.includes("leg") ||
    low.includes("thigh") ||
    low.includes("shin") ||
    low.includes("calf") ||
    low.includes("femur") ||
    low.includes("tibia")
  )
    kind =
      low.includes("band.") || low.includes("join.") || low.includes("root.")
        ? KIND_LEG_COLLAR
        : KIND_LEG;
  else if (HUMAN_MOUTH_LINING_OWNERS.has(baseOwner)) kind = KIND_TRUNK_LINING;
  else kind = KIND_TRUNK;
  // A labelled limb can cross the midsagittal plane. Keep its material
  // attached to the same skeleton branch on either side of that plane.
  const side: number = isMirror || (bilateral && /(?:^|\.)left(?:\.|$)/u.test(low))
    ? 1
    : bilateral && /(?:^|\.)right(?:\.|$)/u.test(low) ? 2 : 0;
  return (kind << 2) | side;
}

/** Quintic step centered at `at` with half-width `half`. */
function ramp(x: number, at: number, half: number): number {
  return smoothstep5((x - (at - half)) / (2 * half));
}

function clamp(x: number, lo: number, hi: number): number {
  return x < lo ? lo : x > hi ? hi : x;
}
