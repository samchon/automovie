import { AutoMovieEngineGravity } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanStep,
  IAutoMovieMotionHumanWalkGait,
  IAutoMovieMotionHumanWalkParams,
} from "@automovie/interface";

import { entry as humanSupportCarryEntry } from "../carrier-support/human-support-carry/entry";
import { on as humanSupportCarryOn } from "../carrier-support/human-support-carry/on";
import { board as humanSupportFrameBoard } from "../carrier-support/human-support-frame/board";
import { walkLevelSupport } from "../walking-terrain/walkLevelSupport";
import { walkLocomote } from "../walking-terrain/walkLocomote";

/**
 * A whole walk or run in a gait, at the level its entry stands on and carried
 * by the support it is on.
 * @param context The occurrence, its entry and the route parameters.
 * @param props The gait and optional support.
 * @param lead The requested first swing foot.
 * @returns The plan, with its foot events and contact windows.
 */
export function planHumanGait(
  context: IAutoMovieMotionHumanActionContext<
    Omit<IAutoMovieMotionHumanWalkParams, "pace">
  >,
  props: IAutoMovieMotionHumanStep.IGait<IAutoMovieMotionHumanWalkGait>,
  lead?: AutoMovieHumanSide,
): IAutoMovieMotionHumanActionPlan {
  const support: string | undefined = props.on?.prop;
  if (support === undefined)
    return walkLevelSupport(context, undefined, (given) =>
      walkLocomote(given, props.gait, lead),
    );
  const planned: IAutoMovieMotionHumanActionPlan = walkLevelSupport(
    { ...context, entry: humanSupportCarryEntry(context, support) },
    support,
    (given) => walkLocomote(given, props.gait, lead),
  );
  humanSupportFrameBoard(
    context,
    support,
    Math.sqrt(
      props.gait.froude *
        AutoMovieEngineGravity.STANDARD *
        context.body.measure.hipHeight,
    ),
  );
  return humanSupportCarryOn(context, planned, support);
}
