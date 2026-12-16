import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBinding,
} from "@automovie/interface";

import { prepareHumanCrawl } from "../../floor-support/crawl/prepareHumanCrawl";
import { noHumanMotionValue } from "../../human-refusal-diagnostics/noHumanMotionValue";
import { withContactWarnings } from "../../partner-contact/withContactWarnings";
import { prepareAuthoredHumanPhaseSequenceResult } from "../../phase-clock/prepareAuthoredHumanPhaseSequenceResult";
import type { IFittedStepRequests } from "./IFittedStepRequests";
import type { IHumanCompositionPlan } from "./IHumanCompositionPlan";

/** Bind the crawl result and its own clock to the admitted publication path. */
export function fitMotionCrawl(
  compose: IHumanCompositionPlan<string, never>["prepare"],
  context: IAutoMovieMotionHumanActionContext,
  request: IFittedStepRequests["crawl"],
  cuts: Pick<IAutoMovieMotionHumanBinding, "interrupts" | "yields" | "balance">,
): ReturnType<typeof compose> {
  const fit: ReturnType<typeof prepareHumanCrawl> = prepareHumanCrawl(context, request);
  if (fit.value === null) return noHumanMotionValue(fit);
  const clock: ReturnType<typeof prepareAuthoredHumanPhaseSequenceResult<"crawling">> =
    prepareAuthoredHumanPhaseSequenceResult<"crawling">(context, {
      phases: [{ name: "crawling", length: fit.value.end, fixed: true, event: false }],
    });
  if (!clock.success) return withContactWarnings({
    ...clock, errors: fit.success ? clock.errors : [...fit.errors, ...clock.errors],
  }, fit);
  return withContactWarnings(compose(context, {
    clocks: [clock.value], parts: [fit], interrupts: {}, ...cuts,
    ...(fit.success && request.kind !== "inchworm" && { decisive: "down" }),
  }), clock);
}
