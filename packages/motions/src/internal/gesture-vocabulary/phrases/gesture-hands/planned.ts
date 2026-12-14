import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanArmPlanned,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import { humanArmPlannedPlanned } from "../../../arm-pose-planning/humanArmPlannedPlanned";
import { prepareHumanArmTargetGoal } from "../../../arm-targeting/prepareHumanArmTargetGoal";
import type { IMovingArm as IGestureHandsMovingArm } from "./IMovingArm";
import type { IPrior as IGestureHandsPrior } from "./IPrior";

/**
 * The moving arms planned over the whole gesture as one trajectory: from the
 * entry's arms to the stroke's goals, held on them through the stroke, and on
 * to the rest arms, read off the gesture's own posture before its arms.
 *
 * @param body The body.
 * @param span The gesture's preparation start, stroke start, retraction start
 * and end.
 * @param moving Each moving hand with its arm at the entry and at rest.
 * @param prior The gesture before its arms at a second, borrowing the
 * planner's FK workspace and ROM projector for that call.
 * @param envelope The same transport share `prior` returns, read without
 * building its geometry.
 * @param plan The arms' handover and span flag
 * (`humanArmPlannedPlanned`'s `plan`); absent, nothing is
 * handed on and the span is not taken to stretch.
 * @returns Each arm's trajectory.
 */
export function planned(
  body: IAutoMovieMotionHumanBody,
  span: IAutoMovieMotionHumanArmPlanned.ISpan,
  moving: readonly IGestureHandsMovingArm[],
  prior: (
    ...args: Parameters<IAutoMovieMotionHumanActionPlan["posture"]>
  ) => IGestureHandsPrior,
  envelope: (t: number) => number,
  plan?: Parameters<typeof humanArmPlannedPlanned>[4],
): ReturnType<typeof humanArmPlannedPlanned> {
  // Within one planning call, `before(t, projection)` and each arm's
  // `goal(posture, t)` read `prior` at the same instant consecutively; reuse
  // the single latest knot evaluation (discarded on return, law-design.md).
  let lastTime: number = Number.NaN;
  let lastPrior: IGestureHandsPrior | undefined;
  function readPrior(
    ...args: Parameters<IAutoMovieMotionHumanActionPlan["posture"]>
  ): IGestureHandsPrior {
    const t: number = args[0];
    if (lastPrior !== undefined && Object.is(t, lastTime)) return lastPrior;
    const computed: IGestureHandsPrior = prior(...args);
    lastTime = t;
    lastPrior = computed;
    return computed;
  }
  return humanArmPlannedPlanned(
    body,
    span,
    moving.map(
      (
        { side, begin, rest }: IGestureHandsMovingArm,
        k: number,
      ): IAutoMovieMotionHumanArmPlanned.IPlanned => {
        const goalOf: ReturnType<typeof prepareHumanArmTargetGoal> =
          prepareHumanArmTargetGoal(body, side);
        return {
          side,
          rest: begin,
          back: rest,
          goal: (
            _posture: IAutoMovieMotionHumanPosture,
            t: number,
          ): IAutoMovieHumanLimbGoal =>
            // One request per moving hand, in the hands' order.
            goalOf(readPrior(t).requests[k]!),
          weight: envelope,
        };
      },
    ),
    (...args): IAutoMovieMotionHumanPosture => readPrior(...args).posture,
    plan,
  );
}
