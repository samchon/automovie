import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBinding,
} from "@automovie/interface";

import { stepApproach } from "../../step/stepApproach";
import type { IFittedStepBinding } from "./IFittedStepBinding";
import type { IFittedStepRequests } from "./IFittedStepRequests";
import type { IHumanCompositionPlan } from "./IHumanCompositionPlan";
import { fitMotionDuration } from "./fitMotionDuration";

/** Bind the approach result and its own clock to the admitted publication path. */
export function fitMotionApproach(
  compose: IHumanCompositionPlan<string, never>["prepare"],
  context: IAutoMovieMotionHumanActionContext,
  request: IFittedStepRequests["approach"],
  cuts: Pick<IAutoMovieMotionHumanBinding, "interrupts" | "yields" | "balance">,
): ReturnType<typeof compose> {
  const fit: ReturnType<typeof stepApproach> = stepApproach(context, request);
  return fitMotionDuration<NonNullable<typeof fit.value>>(
    compose,
    context,
    "travel",
    fit,
    (value: NonNullable<typeof fit.value>): number => value.end,
    (value: NonNullable<typeof fit.value>): IFittedStepBinding => ({
      base: value,
      ...(fit.success && cuts),
    }),
  );
}
