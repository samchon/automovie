import type {
  IAutoMovieMotionHumanActionContext,
} from "@automovie/interface";

import { placeBaseHangingSwing } from "../../action-preparation/placeBaseHangingSwing";
import { withContactWarnings } from "../../partner-contact/withContactWarnings";
import { prepareAuthoredHumanPhaseSequenceResult } from "../../phase-clock/prepareAuthoredHumanPhaseSequenceResult";
import { prepareBaseHangingSwingPlan } from "../../suspension-exercise/prepareBaseHangingSwingPlan";
import type { IFittedStepRequests } from "./IFittedStepRequests";
import type { IHumanCompositionPlan } from "./IHumanCompositionPlan";

/** Bind the barSwing outcome and its realized clock in native diagnostic order. */
export function fitMotionBarSwing(
  compose: IHumanCompositionPlan<string, never>["prepare"],
  context: IAutoMovieMotionHumanActionContext,
  request: IFittedStepRequests["barSwing"],
): ReturnType<typeof compose> {
  const fit: ReturnType<typeof prepareBaseHangingSwingPlan> = prepareBaseHangingSwingPlan(
    context,
    request.props,
    0,
  );
  if (!fit.success) return fit;
  const clock: ReturnType<typeof prepareAuthoredHumanPhaseSequenceResult<"draw" | "swing", "relax">> =
    prepareAuthoredHumanPhaseSequenceResult(context, {
      phases: [
        { name: "draw", length: request.draw, fixed: true },
        {
          name: "swing",
          length: request.props.count * fit.value.profile.period,
          fixed: true,
        },
      ],
      names: { end: "relax" },
    });
  if (!clock.success) return withContactWarnings(clock, fit);
  const base: ReturnType<typeof placeBaseHangingSwing> = placeBaseHangingSwing(
    context,
    {
      phases: clock.value,
      start: "swing",
      end: "end",
      draw: request.props.toward,
    },
    () => ({ success: true, value: fit.value }),
  );
  return withContactWarnings(
    compose(context, {
      clocks: [clock.value],
      parts: [base],
    }),
    fit,
    clock,
  );
}
