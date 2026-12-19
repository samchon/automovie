import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBinding,
} from "@automovie/interface";

import type { IHumanCompositionPlan } from "./composition/IHumanCompositionPlan";

/** Select the whole occurrence binding before its clock and limbs are prepared. */
export function prepareCarrierBinding(
  prepare: IHumanCompositionPlan<string, string>["prepare"],
  context: IAutoMovieMotionHumanActionContext,
  ordinary: IAutoMovieMotionHumanBinding<string, string>,
  carrier: string,
  carried: IAutoMovieMotionHumanBinding<string, string>,
): ReturnType<typeof prepare> {
  return prepare(context, context.carrier?.name === carrier ? carried : ordinary);
}
