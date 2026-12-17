import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBinding,
} from "@automovie/interface";

import { noHumanMotionValue } from "../../human-refusal-diagnostics/noHumanMotionValue";
import { withContactWarnings } from "../../partner-contact/withContactWarnings";
import { prepareAuthoredHumanPhaseSequenceResult } from "../../phase-clock/prepareAuthoredHumanPhaseSequenceResult";
import { stepPrepareLocomote } from "../../step/stepPrepareLocomote";
import type { IFittedStepRequests } from "./IFittedStepRequests";
import type { IHumanCompositionPlan } from "./IHumanCompositionPlan";

/** Bind the locomote result and its own clock to the admitted publication path. */
export function fitMotionLocomote(
  compose: IHumanCompositionPlan<string, never>["prepare"],
  context: IAutoMovieMotionHumanActionContext,
  request: IFittedStepRequests["locomote"],
  cuts: Pick<IAutoMovieMotionHumanBinding, "interrupts" | "yields" | "balance">,
): ReturnType<typeof compose> {
  const walk: ReturnType<typeof stepPrepareLocomote> = stepPrepareLocomote(
    context,
    request,
  );
  if (walk.value === null) return noHumanMotionValue(walk);
  const clock: ReturnType<typeof prepareAuthoredHumanPhaseSequenceResult<"travel", "arrived">> =
    prepareAuthoredHumanPhaseSequenceResult<"travel", "arrived">(context, {
      phases: [
        { name: "travel", length: walk.value.end, fixed: true, event: false },
      ],
      names: walk.success ? { end: "arrived" } : {},
    });
  if (!clock.success) return withContactWarnings({
    ...clock, errors: walk.success ? clock.errors : [...walk.errors, ...clock.errors],
  }, walk);
  const base: ReturnType<typeof walk.value.place> = walk.value.place({
    phases: clock.value,
    start: "travel",
    end: "end",
  });
  return withContactWarnings(
    compose(context, {
      clocks: [clock.value],
      parts: [
        walk.success
          ? base
          : {
              ...base,
              success: false,
              errors: base.success
                ? walk.errors
                : [...walk.errors, ...base.errors],
            },
      ],
      ...cuts,
    }),
    walk,
    clock,
  );
}
