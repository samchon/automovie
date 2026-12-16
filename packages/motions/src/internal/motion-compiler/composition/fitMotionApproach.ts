import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBinding,
} from "@automovie/interface";

import { withContactWarnings } from "../../partner-contact/withContactWarnings";
import { prepareAuthoredHumanPhaseSequenceResult } from "../../phase-clock/prepareAuthoredHumanPhaseSequenceResult";
import { stepApproach } from "../../step/stepApproach";
import type { IFittedStepRequests } from "./IFittedStepRequests";
import type { IHumanCompositionPlan } from "./IHumanCompositionPlan";

/** Bind the approach result and its own clock to the admitted publication path. */
export function fitMotionApproach(
  compose: IHumanCompositionPlan<string, never>["prepare"],
  context: IAutoMovieMotionHumanActionContext,
  request: IFittedStepRequests["approach"],
  cuts: Pick<IAutoMovieMotionHumanBinding, "interrupts" | "yields" | "balance">,
): ReturnType<typeof compose> {
  const walk: ReturnType<typeof stepApproach> = stepApproach(context, request);
  if (!walk.success && walk.value === null) return { ...walk, value: null };
  const clock: ReturnType<typeof prepareAuthoredHumanPhaseSequenceResult<"travel">> =
    prepareAuthoredHumanPhaseSequenceResult<"travel">(context, {
      phases: [{ name: "travel", length: walk.value!.end, fixed: true, event: false }],
    });
  if (!clock.success) return withContactWarnings({
    ...clock, errors: walk.success ? clock.errors : [...walk.errors, ...clock.errors],
  }, walk);
  return compose(context, {
    clocks: [clock.value],
    parts: [clock.warnings === undefined ? walk : withContactWarnings({ ...walk, warnings: clock.warnings }, walk)],
    ...cuts,
  });
}
