import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IFixedHumanHandover } from "./IFixedHumanHandover";
import type { IHumanPlan } from "./IHumanPlan";
import { planHumanAction } from "./planHumanAction";
import { readPreparedHumanPlan } from "./readPreparedHumanPlan";

/** Apply committed contacts once, then lower the admitted plan or its preview. */
export function readHumanActionPlan(
  action: IAutoMovieMotionHumanActionPlan,
  context: Pick<IAutoMovieMotionHumanActionContext, "settled" | "stops" | "handover">,
): IAutoMovieResult<IHumanPlan, IAutoMovieMotionError, IHumanPlan | null> {
  const handover: IFixedHumanHandover | undefined =
    context.handover as IFixedHumanHandover | undefined;
  const isSettled: boolean =
    handover?.placing === true ? false : context.settled === true;
  if (
    !isSettled &&
    handover !== undefined &&
    (action.prepare !== undefined || action.stop !== undefined)
  )
    handover.dependent = true;
  const stops: IAutoMovieMotionHumanActionContext["stops"] = context.stops;
  if (isSettled && stops !== undefined && stops.length !== 0)
    action.stop?.(stops);
  const placed: ReturnType<typeof readPreparedHumanPlan> =
    isSettled
      ? readPreparedHumanPlan(action)
      : { success: true, value: action };
  if (placed.success)
    return { ...placed, value: planHumanAction(placed.value, isSettled) };
  return {
    ...placed,
    value: placed.value === null
      ? null
      : planHumanAction(placed.value, isSettled),
  };
}
