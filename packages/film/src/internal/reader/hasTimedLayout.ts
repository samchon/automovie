import type { IStages } from "../staged/IStages";

/** Whether any timed span selects a layout at all. */
export function hasTimedLayout(spans: readonly IStages.ISpan[]): boolean {
  return spans.some((span) => span.layout !== null);
}
