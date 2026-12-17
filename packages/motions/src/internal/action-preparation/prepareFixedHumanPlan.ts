import type { IAutoMovieMotionHumanActionContext } from "@automovie/interface";

import { same } from "../arm-trajectory/clearance/human-arm-seed/same";
import type { IFixedHumanHandover } from "./IFixedHumanHandover";
import type { IFixedHumanPlan } from "./IFixedHumanPlan";

/**
 * Hand a solved subplan to settlement when it depends only on the entry,
 * the body, the clock and the supplied fixed inputs. A changed scene reader
 * must be resolved by its caller before the result is eligible here.
 */
export function prepareFixedHumanPlan<Result extends { success: boolean }>(
  context: IAutoMovieMotionHumanActionContext,
  slot: IFixedHumanPlan<Result> | undefined,
  inputs: object,
  solve: () => Result,
): Result {
  if (
    slot === undefined ||
    context.carrier !== undefined ||
    context.stops !== undefined
  )
    return solve();
  const { body, entry, offset, tempo }: IAutoMovieMotionHumanActionContext = context;
  const handover: IFixedHumanHandover | undefined =
    context.handover as IFixedHumanHandover | undefined;
  const isSettled: boolean =
    handover?.placing === true ? false : context.settled === true;
  if (isSettled) {
    const earlier: IFixedHumanPlan<Result>["placed"] = slot.placed;
    return earlier !== undefined &&
      earlier.body === body &&
      earlier.entry === entry &&
      Object.is(earlier.offset, offset) &&
      Object.is(earlier.tempo, tempo) &&
      same(earlier.inputs, inputs)
      ? earlier.result
      : solve();
  }
  const result: Result = solve();
  if (result.success)
    slot.placed =
      { body, entry, offset, ...(tempo === undefined ? {} : { tempo }), inputs, result };
  return result;
}
