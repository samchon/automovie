import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import { prepareStrikingTrunkBones } from "../../striking-body/prepareStrikingTrunkBones";
import { prepareDirectArmIk } from "../../support-contacts/prepareDirectArmIk";
import { prepareDirectLegIk } from "../../support-contacts/prepareDirectLegIk";

const SIDES: readonly AutoMovieHumanSide[] = ["left", "right"];

/**
 * Resolve crawl limb goals analytically via closed-form two-bone leg and arm IK
 * (`ozz-animation` `744eb9d99f`, `IKTwoBoneJob`) over a 12-bone trunk FK pass.
 *
 * Each limb that reaches strictly inside ROM without clamping is written
 * directly into `posture.joints` and removed from `posture.limbs`, allowing
 * downstream evaluation to skip per-frame swivel searches and full-body refit.
 * Any limb that approaches ROM or lacks a bend/rotation hint keeps its original
 * limb goal unchanged for the canonical solver fallback.
 */
export function prepareDirectCrawlPose(
  body: IAutoMovieMotionHumanBody,
): (posture: IAutoMovieMotionHumanPosture) => IAutoMovieMotionHumanPosture {
  const trunkBones = prepareStrikingTrunkBones(body, [
    "hips",
    "spine",
    "chest",
    "upperChest",
    "leftUpperLeg",
    "leftLowerLeg",
    "rightUpperLeg",
    "rightLowerLeg",
    "leftShoulder",
    "leftUpperArm",
    "rightShoulder",
    "rightUpperArm",
  ]);
  const directLeg: ReturnType<typeof prepareDirectLegIk> =
    prepareDirectLegIk(body);
  const directArm: ReturnType<typeof prepareDirectArmIk> =
    prepareDirectArmIk(body);
  return (
    posture: IAutoMovieMotionHumanPosture,
  ): IAutoMovieMotionHumanPosture => {
    const limbs: IAutoMovieMotionHumanPosture["limbs"] = posture.limbs;
    if (
      limbs.leftLeg === undefined &&
      limbs.rightLeg === undefined &&
      limbs.leftArm === undefined &&
      limbs.rightArm === undefined
    )
      return posture;
    const bones: IAutoMovieResolvedBones = trunkBones({
      ...posture,
      limbs: {},
    });
    const joints: IAutoMovieMotionHumanPosture["joints"] = {
      ...posture.joints,
    };
    const remaining: IAutoMovieMotionHumanPosture["limbs"] = {};
    let solvedAny: boolean = false;
    for (const side of SIDES) {
      const legKey: "leftLeg" | "rightLeg" =
        side === "left" ? "leftLeg" : "rightLeg";
      const legGoal: IAutoMovieHumanLimbGoal | undefined = limbs[legKey];
      if (legGoal !== undefined) {
        if (
          legGoal.rotation !== undefined &&
          legGoal.bend !== undefined &&
          directLeg(
            side,
            bones,
            legGoal.point,
            legGoal.rotation,
            legGoal.bend,
            joints,
          )
        ) {
          solvedAny = true;
        } else {
          remaining[legKey] = legGoal;
        }
      }
      const armKey: "leftArm" | "rightArm" =
        side === "left" ? "leftArm" : "rightArm";
      const armGoal: IAutoMovieHumanLimbGoal | undefined = limbs[armKey];
      if (armGoal !== undefined) {
        if (
          armGoal.rotation !== undefined &&
          armGoal.bend !== undefined &&
          directArm(
            side,
            bones,
            armGoal.point,
            armGoal.rotation,
            armGoal.bend,
            joints,
          )
        ) {
          solvedAny = true;
        } else {
          remaining[armKey] = armGoal;
        }
      }
    }
    return solvedAny ? { ...posture, joints, limbs: remaining } : posture;
  };
}
