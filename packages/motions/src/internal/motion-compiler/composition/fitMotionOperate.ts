import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBinding,
} from "@automovie/interface";

import { prepareGripOperate } from "../../grip/prepareGripOperate";
import type { IFittedStepBinding } from "./IFittedStepBinding";
import type { IFittedStepRequests } from "./IFittedStepRequests";
import type { IHumanCompositionPlan } from "./IHumanCompositionPlan";
import { fitMotionDuration } from "./fitMotionDuration";

/** Bind the operate result and its own clock to the admitted publication path. */
export function fitMotionOperate(
  compose: IHumanCompositionPlan<string, never>["prepare"],
  context: IAutoMovieMotionHumanActionContext,
  request: IFittedStepRequests["operate"],
  cuts: Pick<IAutoMovieMotionHumanBinding, "interrupts" | "yields" | "balance">,
): ReturnType<typeof compose> {
  const fit: ReturnType<typeof prepareGripOperate> = prepareGripOperate(
    context,
    request,
  );
  return fitMotionDuration<NonNullable<typeof fit.value>>(
    compose,
    context,
    "operate",
    fit,
    (value: NonNullable<typeof fit.value>): number => value.end,
    (value: NonNullable<typeof fit.value>): IFittedStepBinding => ({
      base: value,
      ...(fit.success && { ...cuts, decisive: value.decisive }),
    }),
  );
}
