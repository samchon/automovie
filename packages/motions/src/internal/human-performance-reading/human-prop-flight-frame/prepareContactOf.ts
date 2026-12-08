import {
  AutoMovieEngineAir,
  AutoMovieEngineRigidTransform,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanPropFlight,
  IAutoMovieMotionHumanPropOutcome,
  IAutoMovieMotionPropLaunch,
  IAutoMovieProjectile,
  IAutoMovieProjectileState,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { IHumanPerformanceState } from "../../performance-state/IHumanPerformanceState";
import { prepareDecide as humanPropOutcomePrepareDecide } from "../../prop-flight/human-prop-outcome/prepareDecide";
import { prepareRest as humanPropOutcomePrepareRest } from "../../prop-flight/human-prop-outcome/prepareRest";
import { prepareOriginFrame } from "./prepareOriginFrame";
import { prepareStruckFrame } from "./prepareStruckFrame";

/**
 * Place the contact on the film clock and express the displayed rest relative
 * to what it struck.
 */
export function prepareContactOf(
  self: IHumanPerformanceState,
  prop: IAutoMovieMotionHumanProp,
  sphere: IAutoMovieMotionPropLaunch["sphere"],
): (
  meeting: IAutoMovieMotionHumanPropOutcome.IMeeting,
  projectile: IAutoMovieProjectile,
  zero: number,
) => IAutoMovieMotionHumanPropFlight.IContact {
  const origin: ReturnType<typeof prepareOriginFrame> =
    prepareOriginFrame(sphere);
  const rest: ReturnType<typeof humanPropOutcomePrepareRest> =
    humanPropOutcomePrepareRest(prop, sphere?.radius);
  const decide: ReturnType<typeof humanPropOutcomePrepareDecide> =
    humanPropOutcomePrepareDecide(prop, sphere?.radius);
  return (
    meeting: IAutoMovieMotionHumanPropOutcome.IMeeting,
    projectile: IAutoMovieProjectile,
    zero: number,
  ): IAutoMovieMotionHumanPropFlight.IContact => {
    const state: IAutoMovieProjectileState = AutoMovieEngineAir.prepareProjectile(
      projectile,
    )(meeting.hit.time);
    const world: IAutoMovieRigidTransform = origin(
      rest(meeting.struck, state),
      state.rotation!,
    );
    const carrier: IAutoMovieRigidTransform | undefined = prepareStruckFrame(
      self,
      meeting.struck,
    )(zero + meeting.hit.time);
    return {
      struck: meeting.struck,
      point: meeting.hit.point,
      normal: meeting.hit.normal!,
      velocity: state.velocity,
      offset:
        carrier === undefined
          ? world
          : AutoMovieEngineRigidTransform.prepareRelative(carrier)(world),
      outcome: decide(meeting.struck)?.kind ?? "stick",
    };
  };
}
