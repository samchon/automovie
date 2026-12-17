import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanPartActionPlan,
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";

import { placeHumanActionResult } from "../../action-preparation/placeHumanActionResult";
import { prepareHumanPart } from "../../action-preparation/prepareHumanPart";
import { prepareHumanPlan } from "../../action-preparation/prepareHumanPlan";
import { readHumanActionPlan } from "../../action-preparation/readHumanActionPlan";

/** Project the realized prefix without reading a plan under delegated support. */
export function prepareMotionActionPlan(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanPartActionPlan["props"],
): IAutoMovieMotionHumanAuthoring.IPartOutcome {
  if (props.skipCarrier && context.carrier !== undefined)
    return prepareHumanPart({});
  const { source, plan }: typeof props = props;
  const placed: ReturnType<typeof readHumanActionPlan> = source === undefined
    ? readHumanActionPlan(plan, context)
    : placeHumanActionResult(source, context);
  if (placed.success)
    return { ...placed, value: prepareHumanPlan(placed.value) };
  if (placed.value === null) return { ...placed, value: null };
  const value: IAutoMovieMotionHumanPreparedPart & { end?: number } = prepareHumanPlan(
    placed.value,
  );
  if (source !== undefined) value.end = placed.value.end;
  return { ...placed, value };
}
