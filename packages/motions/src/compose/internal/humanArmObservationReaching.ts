import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanArmClearance,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
  IAutoMoviePoseResolution,
} from "@automovie/interface";
import { prepareHumanPoseResolution } from "../../posture/internal/prepareHumanPoseResolution";
import { resolveHumanPosture } from "../../posture/internal/resolveHumanPosture";
import { humanArmObservationReachingPose } from "./humanArmObservationReachingPose";

/*
 * Physical observations used by arm planning and target feedback: travel
 * duration, perceived goals and rigid contact sites on the actual body.
 */

/*
 * The time a reach on the joint-space blend from one arm to another takes:
 * its wrist's arc timed as a reach-to-grasp to a point by the two-factor
 * movement-time model (McIntosh, Mon-Williams and Tresilian 2018,
 * `humanTimingAimed`). The arm planner paces the reach by the
 * peak that timing gives its straight trajectory (Flash and Hogan 1985's
 * minimum-jerk peak, `HumanArmTrajectoryModel.UNIT`), so a detour takes
 * proportionally longer.
 * Parameter body: The body.
 * Parameter posture: The posture the arm moves in.
 * Parameter side: The arm.
 * Parameter from: The arm at the start.
 * Parameter to: The arm at the end.
 * Parameter source: Optional exact FK source borrowed from this same synchronous
 * unchanged-body plan.
 * Parameter projection: Optional genuine same-body ROM metadata borrowed by the
 * actual raw-base solve.
 * Returns: Seconds.
 */
export function humanArmObservationReaching(
  body: IAutoMovieMotionHumanBody,
  posture: IAutoMovieMotionHumanPosture,
  side: AutoMovieHumanSide,
  from: IAutoMovieMotionHumanArmClearance.IArm,
  to: IAutoMovieMotionHumanArmClearance.IArm,
  source?: IAutoMoviePoseResolution.ISource,
  projection?: IAutoMovieMotionHumanPosture.Projection | undefined,
): number {
  const resolution: IAutoMoviePoseResolution.Getter =
    prepareHumanPoseResolution(source);
  const limbs: IAutoMovieMotionHumanPosture["limbs"] = { ...posture.limbs };
  delete limbs[`${side}Arm`];
  const base: IAutoMoviePose = resolveHumanPosture(body, {
      ...posture,
      limbs,
    }, undefined, undefined, resolution).pose;
  return humanArmObservationReachingPose(body, base, side, from, to, resolution);
}
