import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanArmPlanned,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
} from "@automovie/interface";

import { HumanArmTrajectoryModel } from "../../posture/internal/HumanArmTrajectoryModel";
import { clearHumanLimbGoal } from "../../internal/limb-chain-placement/clearHumanLimbGoal";
import { prepareResolveHumanPosture } from "../../internal/body-kinematics/prepareResolveHumanPosture";
import type { IHumanArmObservationMoved } from "./IHumanArmObservationMoved";
import { prepareHumanArmObservationAim } from "../../internal/arm-observation/prepareHumanArmObservationAim";
import { prepareHumanArmObservationLimbs } from "../../internal/arm-observation/prepareHumanArmObservationLimbs";
import { prepareHumanArmObservationSite } from "./prepareHumanArmObservationSite";

/*
 * How far a planned arm's goal has moved at a time of its hold since the
 * plan perceived it: the site the goal puts the hand on now (a person one
 * frame behind), less the site the plan used for that time, both on the
 * pose at the time. Zero wherever the goal has not moved since the plan.
 * Parameter body: The body.
 * Parameter carry: The arm.
 * Returns: The reader, at the posture so far at a time, that time, on the hold,
 * and optional genuine same-body ROM metadata borrowed through the solve and
 * goal callbacks, of the sites' difference, metres, the contact in the hand's
 * frame, and the base the arm is read against.
 */
export function prepareHumanArmObservationMoved(
  body: IAutoMovieMotionHumanBody,
  carry: IAutoMovieMotionHumanArmPlanned.IPlanned,
): (
  posture: IAutoMovieMotionHumanPosture,
  t: number,
  projection?: IAutoMovieMotionHumanPosture.Projection | undefined,
) => IHumanArmObservationMoved {
  const without: ReturnType<typeof prepareHumanArmObservationLimbs> =
    prepareHumanArmObservationLimbs(carry.side);
  const site: ReturnType<typeof prepareHumanArmObservationSite> =
    prepareHumanArmObservationSite(body, carry);
  const aim: ReturnType<typeof prepareHumanArmObservationAim> =
    prepareHumanArmObservationAim(carry);
  const resolve: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(body);
  return (
    posture: IAutoMovieMotionHumanPosture,
    t: number,
    projection?: IAutoMovieMotionHumanPosture.Projection | undefined,
  ): IHumanArmObservationMoved => {
    const pose: IAutoMoviePose = resolve({
      ...posture,
      limbs: without(posture.limbs),
    }).pose;
    const goal: IAutoMovieHumanLimbGoal = carry.goal(posture, t, projection);
    const current: HumanArmTrajectoryModel.ISite = site(pose, goal);
    const perceived: HumanArmTrajectoryModel.ISite = site(
      pose,
      aim(posture, t, projection),
    );
    return {
      error: AutoMovieEngineVector3.subtract(current.point, perceived.point),
      contact: current.contact,
      base: {
        pose,
        others: [...clearHumanLimbGoal(goal), ...(goal.rests ?? [])],
        ...(goal.rests === undefined || goal.rests.length === 0
          ? {}
          : { rests: goal.rests }),
      },
    };
  };
}
