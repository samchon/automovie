import type { IAutoMovieMotionHumanActionContext, IAutoMovieMotionHumanAuthoring, IAutoMovieMotionHumanPartActionPlan } from "@automovie/interface";

import { prepareHumanPart } from "../../action-preparation/prepareHumanPart";
import { prepareHumanPlan } from "../../action-preparation/prepareHumanPlan";
import { readHumanActionPlan } from "../../action-preparation/readHumanActionPlan";

/** Project the realized prefix without reading a plan under delegated support. */
export function prepareMotionActionPlan(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanPartActionPlan["props"],
): IAutoMovieMotionHumanAuthoring.IPartOutcome {
  if (props.skipCarrier && context.carrier !== undefined) return prepareHumanPart({});
  const placed: ReturnType<typeof readHumanActionPlan> = readHumanActionPlan(props.plan, context);
  if (placed.success) return { ...placed, value: prepareHumanPlan(placed.value) };
  return { ...placed, value: placed.value === null ? null : prepareHumanPlan(placed.value) };
}
