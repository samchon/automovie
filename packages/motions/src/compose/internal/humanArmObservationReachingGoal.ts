import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanArmClearance,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
  IAutoMoviePoseResolution,
} from "@automovie/interface";
import { isHumanArmAlone } from "../../posture/internal/isHumanArmAlone";
import { prepareHumanPoseResolution } from "../../posture/internal/prepareHumanPoseResolution";
import { resolveHumanPosture } from "../../posture/internal/resolveHumanPosture";
import { humanArmAnglesAngles } from "./AutoMovieMotionHumanArmAngles";
import { fitHumanLimb } from "../../posture/internal/fitHumanLimb";
import { humanArmObservationReachingPose } from "./humanArmObservationReachingPose";

/*
 * reaching from an arm at rest to the arm a posture's solve fits for a
 * goal, with the posture's pose without that arm resolved once for both: the
 * base the arcs are measured on and, where the arm is the last limb the solve
 * fits and fits alone (`isHumanArmAlone`), the pose the goal's arm is fitted
 * on.
 * Parameter body: The body.
 * Parameter posture: The posture the arm moves in; its own goal for this arm is
 * not read.
 * Parameter side: The arm.
 * Parameter from: The arm at the start.
 * Parameter goal: The arm's goal at the end, world or attached.
 * Parameter maximumSpeed: Optional elbow and wrist travel limit in metres per
 * second during transport.
 * Returns: Seconds.
 */
export function humanArmObservationReachingGoal(
  body: IAutoMovieMotionHumanBody,
  posture: IAutoMovieMotionHumanPosture,
  side: AutoMovieHumanSide,
  from: IAutoMovieMotionHumanArmClearance.IArm,
  goal: IAutoMovieHumanLimbGoal,
  maximumSpeed?: number,
): number {
  const resolution: IAutoMoviePoseResolution.Getter =
    prepareHumanPoseResolution();
  const limb: "leftArm" | "rightArm" = `${side}Arm`;
  const limbs: IAutoMovieMotionHumanPosture["limbs"] = { ...posture.limbs };
  delete limbs[limb];
  const base: IAutoMoviePose = resolveHumanPosture(
    body,
    {
      ...posture,
      limbs,
    },
    undefined,
    undefined,
    resolution,
  ).pose;
  const fitted: IAutoMoviePose = isHumanArmAlone(posture.limbs, side)
    ? fitHumanLimb(
        body,
        base,
        limb,
        goal,
        ["left", "right"],
        undefined,
        undefined,
        resolution,
      ).pose
    : resolveHumanPosture(
        body,
        {
          ...posture,
          limbs: { ...posture.limbs, [limb]: goal },
        },
        undefined,
        undefined,
        resolution,
      ).pose;
  return humanArmObservationReachingPose(
    body,
    base,
    side,
    from,
    humanArmAnglesAngles(fitted, side),
    resolution,
    maximumSpeed,
  );
}
