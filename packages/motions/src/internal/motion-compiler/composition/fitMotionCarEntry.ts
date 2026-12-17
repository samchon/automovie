import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBinding,
} from "@automovie/interface";

import { prepareHumanBaseSummary } from "../../part-composition/prepareHumanBaseSummary";
import { prepareBaseCarEntry } from "../../vehicle-transfers/prepareBaseCarEntry";
import type { IFittedStepRequests } from "./IFittedStepRequests";
import type { IHumanCompositionPlan } from "./IHumanCompositionPlan";

/** Bind the carEntry result and its own clock to the admitted publication path. */
export function fitMotionCarEntry(
  compose: IHumanCompositionPlan<string, never>["prepare"],
  context: IAutoMovieMotionHumanActionContext,
  request: IFittedStepRequests["carEntry"],
  cuts: Pick<IAutoMovieMotionHumanBinding, "interrupts" | "yields" | "balance">,
): ReturnType<typeof compose> {
  const entry: ReturnType<typeof prepareBaseCarEntry> = prepareBaseCarEntry(
    context,
    request,
  );
  if (!entry.success) return entry.value === null
    ? { ...entry, value: null }
    : prepareHumanBaseSummary(context, {
        summaries: [{ end: entry.value.end, events: (): [] => [] }],
        parts: [{ ...entry, value: entry.value.base }],
      });
  return compose(context, {
    clocks: [entry.value.phases],
    parts: [{ ...entry, value: entry.value.base }],
    ...cuts,
  });
}
