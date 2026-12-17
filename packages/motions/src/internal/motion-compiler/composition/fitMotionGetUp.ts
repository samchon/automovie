import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBinding,
} from "@automovie/interface";

import { baseGetUp } from "../../base/baseGetUp";
import type { IFittedStepBinding } from "./IFittedStepBinding";
import type { IFittedStepRequests } from "./IFittedStepRequests";
import type { IHumanCompositionPlan } from "./IHumanCompositionPlan";
import { fitMotionDuration } from "./fitMotionDuration";

/** Bind the getUp outcome and its realized clock in native diagnostic order. */
export function fitMotionGetUp(
  compose: IHumanCompositionPlan<string, never>["prepare"],
  context: IAutoMovieMotionHumanActionContext,
  request: IFittedStepRequests["getUp"],
  cuts: Pick<IAutoMovieMotionHumanBinding, "interrupts" | "yields" | "balance">,
): ReturnType<typeof compose> {
  const fit: ReturnType<typeof baseGetUp> = baseGetUp(context, request);
  if (fit.success)
    return compose(context, { clocks: [request.phases], parts: [fit], ...cuts });
  return fitMotionDuration<NonNullable<typeof fit.value>>(
    compose,
    context,
    "rise",
    fit,
    (value: NonNullable<typeof fit.value>): number => value.end,
    (value: NonNullable<typeof fit.value>): IFittedStepBinding => ({
      base: value,
    }),
  );
}
