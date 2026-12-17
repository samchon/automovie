import type {
  IAutoMovieMotionHumanActionContext,
} from "@automovie/interface";

import { prepareImmersedSwim } from "../../surface-swim/prepareImmersedSwim";
import type { IFittedStepBinding } from "./IFittedStepBinding";
import type { IFittedStepRequests } from "./IFittedStepRequests";
import type { IHumanCompositionPlan } from "./IHumanCompositionPlan";
import { fitMotionDuration } from "./fitMotionDuration";

/** Bind the immersed outcome and its realized clock in native diagnostic order. */
export function fitMotionImmersed(
  compose: IHumanCompositionPlan<string, never>["prepare"],
  context: IAutoMovieMotionHumanActionContext,
  request: IFittedStepRequests["immersed"],
): ReturnType<typeof compose> {
  const fit: ReturnType<typeof prepareImmersedSwim> = prepareImmersedSwim(
    request,
  );
  return fitMotionDuration<NonNullable<typeof fit.value>>(
    compose,
    context,
    "immersed",
    fit,
    (): number => request.params.duration,
    (value: NonNullable<typeof fit.value>): IFittedStepBinding => ({
      base: value,
    }),
  );
}
