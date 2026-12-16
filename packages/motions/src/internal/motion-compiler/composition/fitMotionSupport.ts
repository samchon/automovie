import type {
  AutoMovieMotionHumanChannelClaim,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBinding,
  IAutoMovieMotionHumanPreparedContact,
} from "@automovie/interface";

import { baseSupport } from "../../base/baseSupport";
import { noHumanMotionValue } from "../../human-refusal-diagnostics/noHumanMotionValue";
import { withContactWarnings } from "../../partner-contact/withContactWarnings";
import { prepareAuthoredHumanPhaseSequenceResult } from "../../phase-clock/prepareAuthoredHumanPhaseSequenceResult";
import type { IFittedStepRequests } from "./IFittedStepRequests";
import type { IHumanCompositionPlan } from "./IHumanCompositionPlan";

/** Bind the support result and its own clock to the admitted publication path. */
export function fitMotionSupport(
  compose: IHumanCompositionPlan<string, never>["prepare"],
  context: IAutoMovieMotionHumanActionContext,
  request: IFittedStepRequests["support"],
  cuts: Pick<IAutoMovieMotionHumanBinding, "interrupts" | "yields" | "balance">,
): ReturnType<typeof compose> {
  const fit: ReturnType<typeof baseSupport> = baseSupport(context, request);
  if (fit.value === null) return noHumanMotionValue(fit);
  const end: number | undefined = fit.value.end;
  if (end === undefined) {
    if (fit.success) throw new Error("Prepared support stances have no end");
    return { ...fit, value: null };
  }
  const clock: ReturnType<typeof prepareAuthoredHumanPhaseSequenceResult<"support">> =
    prepareAuthoredHumanPhaseSequenceResult<"support">(context, {
      phases: [{ name: "support", length: end, fixed: true, event: false }],
    });
  if (!clock.success) return withContactWarnings({
    ...clock, errors: fit.success ? clock.errors : [...fit.errors, ...clock.errors],
  }, fit);
  const yields: AutoMovieMotionHumanChannelClaim[] = ["head"];
  if (!fit.value.contacts.some(({ part }: IAutoMovieMotionHumanPreparedContact): boolean => part === "leftHand"))
    yields.push("leftArm", "leftHand");
  if (!fit.value.contacts.some(({ part }: IAutoMovieMotionHumanPreparedContact): boolean => part === "rightHand"))
    yields.push("rightArm", "rightHand");
  return compose(context, {
    clocks: [clock.value],
    parts: [clock.warnings === undefined
      ? fit
      : { ...fit, warnings: [...(fit.warnings ?? []), ...clock.warnings] }],
    ...cuts, yields,
  });
}
