import { AutoMovieEngineGravity } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanStep,
  IAutoMovieMotionHumanWalkGait,
  IAutoMovieMotionHumanWalkParams,
} from "@automovie/interface";

import { HumanSupportCarry } from "../../carrier/internal/HumanSupportCarry";
import { HumanSupportFrame } from "../../carrier/internal/HumanSupportFrame";
import { walkLevelSupport } from "../walking-terrain/walkLevelSupport";
import { walkLocomote } from "../../compose/locomotion/walkLocomote";

/*
 * A whole walk or run in a gait, at the level its entry stands on and carried
 * by the support it is on.
 * Parameter context: The occurrence, its entry and the route parameters.
 * Parameter props: The gait and optional support.
 * Parameter lead: The requested first swing foot.
 * Returns: The plan, with its foot events and contact windows.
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
    { ...context, entry: HumanSupportCarry.entry(context, support) },
    support,
    (given) => walkLocomote(given, props.gait, lead),
  );
  HumanSupportFrame.board(
    context,
    support,
    Math.sqrt(
      props.gait.froude *
        AutoMovieEngineGravity.STANDARD *
        context.body.measure.hipHeight,
    ),
  );
  return HumanSupportCarry.on(context, planned, support);
}
