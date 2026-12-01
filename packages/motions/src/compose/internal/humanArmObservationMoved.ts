import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanArmPlanned,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
  IAutoMoviePoseResolution,
} from "@automovie/interface";
import { HumanArmTrajectoryModel } from "../../posture/internal/HumanArmTrajectoryModel";
import { clearHumanLimbGoal } from "../../posture/internal/humanLimbGoalClear";
import { prepareHumanPoseResolution } from "../../posture/internal/prepareHumanPoseResolution";
import { resolveHumanPosture } from "../../posture/internal/resolveHumanPosture";
import type { IHumanArmObservationMoved } from "./IHumanArmObservationMoved";
import { humanArmObservationAim } from "./humanArmObservationAim";
import { humanArmObservationSite } from "./humanArmObservationSite";

/*
 * How far a planned arm's goal has moved at a second of its hold since the
 * plan perceived it: the site the goal puts the hand on now (a person one
 * frame behind), less the site the plan used for that second, both on the
 * pose at the second. Zero wherever the goal has not moved since the plan.
 * Parameter body: The body.
 * Parameter carry: The arm.
 * Parameter posture: The posture so far at the second.
 * Parameter seconds: The second, on the hold.
 * Parameter source: Optional same-body FK metadata borrowed through the solve and
 * both goal callbacks.
 * Parameter projection: Optional genuine same-body ROM metadata borrowed through
 * the solve and goal callbacks.
 * Returns: The sites' difference, metres, the contact in the hand's frame,
 * and the base the arm is read against.
 */
export function humanArmObservationMoved(
  body: IAutoMovieMotionHumanBody,
  carry: IAutoMovieMotionHumanArmPlanned.IPlanned,
  posture: IAutoMovieMotionHumanPosture,
  seconds: number,
  source?: IAutoMoviePoseResolution.ISource,
  projection?: IAutoMovieMotionHumanPosture.Projection | undefined,
): IHumanArmObservationMoved {
  const resolution: IAutoMoviePoseResolution.Getter =
    prepareHumanPoseResolution(source);
  const limbs: IAutoMovieMotionHumanPosture["limbs"] = { ...posture.limbs };
  delete limbs[`${carry.side}Arm`];
  const pose: IAutoMoviePose = resolveHumanPosture(body, {
      ...posture,
      limbs,
    }, undefined, undefined, resolution).pose;
  const goal: IAutoMovieHumanLimbGoal = carry.goal(
    posture,
    seconds,
    resolution,
    projection,
  );
  const now: HumanArmTrajectoryModel.ISite = humanArmObservationSite(
    body,
    pose,
    carry,
    goal,
    resolution,
  );
  const then: HumanArmTrajectoryModel.ISite = humanArmObservationSite(
    body,
    pose,
    carry,
    humanArmObservationAim(carry, posture, seconds, resolution, projection),
    resolution,
  );
  return {
    error: AutoMovieEngineVector3.subtract(now.point, then.point),
    contact: now.contact,
    base: {
      pose,
      others: [...clearHumanLimbGoal(goal), ...(goal.rests ?? [])],
      ...(goal.rests === undefined || goal.rests.length === 0
        ? {}
        : { rests: goal.rests }),
    },
  };
}
