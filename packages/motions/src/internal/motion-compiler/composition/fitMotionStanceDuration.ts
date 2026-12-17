import type {
  IAutoMovieMotionHumanActionContext,
} from "@automovie/interface";

import { baseSupport } from "../../base/baseSupport";
import type { IFittedStepBinding } from "./IFittedStepBinding";
import type { IFittedStepRequests } from "./IFittedStepRequests";
import type { IHumanCompositionPlan } from "./IHumanCompositionPlan";
import { fitMotionDuration } from "./fitMotionDuration";

/** Bind the stanceDuration outcome and its realized clock in native diagnostic order. */
export function fitMotionStanceDuration(
  compose: IHumanCompositionPlan<string, never>["prepare"],
  context: IAutoMovieMotionHumanActionContext,
  request: IFittedStepRequests["stanceDuration"],
): ReturnType<typeof compose> {
  const fit: ReturnType<typeof baseSupport> = baseSupport(
    context,
    request.props,
  );
  return fitMotionDuration<NonNullable<typeof fit.value>>(
    compose,
    context,
    "support",
    fit,
    (value: NonNullable<typeof fit.value>): number | undefined => value.end,
    (value: NonNullable<typeof fit.value>): IFittedStepBinding => ({
      base: value,
      ...(fit.success && { decisive: request.decisive }),
    }),
  );
}
