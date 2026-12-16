import type { IHumanWorkerSlice } from "./IHumanWorkerSlice";
import type { IHumanWorkerSummary } from "./IHumanWorkerSummary";

/**
 * Merge dispatch windows across workers before reporting occupied wall time.
 * A nested or overlapping window can increase CPU without extending the union.
 * The caller's elapsed time already includes every joined worker interval.
 */
export function summarizeHumanWorkerSlices(
  slices: readonly IHumanWorkerSlice[],
): IHumanWorkerSummary {
  let activeMs: number = 0;
  let cpuMs: number = 0;
  let endMs: number = -Infinity;
  let failures: number = 0;
  let outputBytes: number = 0;
  for (const slice of [...slices].sort(
    (a: IHumanWorkerSlice, b: IHumanWorkerSlice): number => a.startMs - b.startMs,
  )) {
    activeMs += Math.max(0, slice.endMs - Math.max(endMs, slice.startMs));
    endMs = Math.max(endMs, slice.endMs);
    cpuMs += slice.cpuMs;
    outputBytes += slice.outputBytes;
    if (slice.failed) ++failures;
  }
  return { activeMs, cpuMs, outputBytes, failures };
}

