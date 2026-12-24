import type { IGaitEvent } from "./IGaitEvent";
import type { IGaitStep } from "./IGaitStep";

/** Name every landing `footfall<n>`, numbered from 1. */
export function nameFootfalls(steps: readonly IGaitStep[]): IGaitEvent[] {
  return steps.map(
    (step: IGaitStep, k: number): IGaitEvent => ({
      name: "footfall" + (k + 1),
      second: step.land,
    }),
  );
}
