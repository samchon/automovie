import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBinding,
  IAutoMovieMotionHumanSit,
} from "@automovie/interface";

import { basePrepareSeating } from "../../base/basePrepareSeating";
import type { IFittedStepBinding } from "./IFittedStepBinding";
import type { IHumanCompositionPlan } from "./IHumanCompositionPlan";
import { fitMotionDuration } from "./fitMotionDuration";

/** A refused seat transition keeps only the channels the retained support yields. */
export function fitHumanSeating(
  transition: boolean,
  compose: IHumanCompositionPlan<string, never>["prepare"],
  context: IAutoMovieMotionHumanActionContext,
  request: IAutoMovieMotionHumanSit.IParams,
  cuts: Pick<IAutoMovieMotionHumanBinding, "interrupts" | "yields" | "balance">,
): ReturnType<typeof compose> {
  const fit: ReturnType<typeof basePrepareSeating> = basePrepareSeating(
    context,
    request,
    undefined,
  );
  return fitMotionDuration<NonNullable<typeof fit.value>>(
    compose,
    context,
    "sit",
    fit,
    (value: NonNullable<typeof fit.value>): number => value.end,
    (value: NonNullable<typeof fit.value>): IFittedStepBinding => ({
      base: value.part,
      ...(transition && !fit.success ? { yields: cuts.yields } : cuts),
      ...(fit.success && fit.value.decisive !== undefined && { decisive: fit.value.decisive }),
    }),
  );
}
