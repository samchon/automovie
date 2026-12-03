import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanArmClearance,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";
import { prepareResolveHumanPosture } from "../../posture/internal/prepareResolveHumanPosture";
import { prepareHumanArmObservationReachingPose } from "./prepareHumanArmObservationReachingPose";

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
 * Parameter side: The arm.
 * Returns: The reader of seconds, at the posture the arm moves in and the arm at
 * the start and at the end.
 */
export function prepareHumanArmObservationReaching(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
): (
  posture: IAutoMovieMotionHumanPosture,
  from: IAutoMovieMotionHumanArmClearance.IArm,
  to: IAutoMovieMotionHumanArmClearance.IArm,
) => number {
  const without: ReturnType<typeof prepareHumanArmObservationLimbs> =
    prepareHumanArmObservationLimbs(side);
  const reaching: ReturnType<typeof prepareHumanArmObservationReachingPose> =
    prepareHumanArmObservationReachingPose(body, side);
  const resolve: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(body);
  return (
    posture: IAutoMovieMotionHumanPosture,
    from: IAutoMovieMotionHumanArmClearance.IArm,
    to: IAutoMovieMotionHumanArmClearance.IArm,
  ): number =>
    reaching(
      resolve({ ...posture, limbs: without(posture.limbs) }).pose,
      from,
      to,
    );
}

/*
 * A posture's limb goals without one arm's.
 * Parameter side: The arm.
 * Returns: The reader, at the goals.
 */
export function prepareHumanArmObservationLimbs(
  side: AutoMovieHumanSide,
): (
  limbs: IAutoMovieMotionHumanPosture["limbs"],
) => IAutoMovieMotionHumanPosture["limbs"] {
  return side === "left"
    ? ({
        leftArm: _,
        ...others
      }: IAutoMovieMotionHumanPosture["limbs"]): IAutoMovieMotionHumanPosture["limbs"] =>
        others
    : ({
        rightArm: _,
        ...others
      }: IAutoMovieMotionHumanPosture["limbs"]): IAutoMovieMotionHumanPosture["limbs"] =>
        others;
}
