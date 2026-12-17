import type {
  IAutoMovieMotionHumanActionContext,
} from "@automovie/interface";

import { prepare as typePassage } from "../../device-touch/human-typing-passage/prepare";
import type { IFittedStepBinding } from "./IFittedStepBinding";
import type { IFittedStepRequests } from "./IFittedStepRequests";
import type { IHumanCompositionPlan } from "./IHumanCompositionPlan";
import { fitMotionDuration } from "./fitMotionDuration";

/** Bind the typing outcome and its realized clock in native diagnostic order. */
export function fitMotionTyping(
  compose: IHumanCompositionPlan<string, never>["prepare"],
  context: IAutoMovieMotionHumanActionContext,
  request: IFittedStepRequests["typing"],
): ReturnType<typeof compose> {
  const fit: ReturnType<typeof typePassage> = typePassage(context, request);
  return fitMotionDuration<NonNullable<typeof fit.value>>(
    compose,
    context,
    "typing",
    fit,
    (value: NonNullable<typeof fit.value>): number => value.end,
    (value: NonNullable<typeof fit.value>): IFittedStepBinding => ({
      base: value.part,
    }),
  );
}
