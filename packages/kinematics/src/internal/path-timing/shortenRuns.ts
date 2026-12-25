import type { ITimingRun } from "./ITimingRun";
import { weighRuns } from "./weighRuns";

/**
 * Divide a duration that is too short for all stretches and pauses.
 *
 * The pauses stay as they are stated and the stretches share the rest of the time. Pauses
 * that fill the whole time are shortened to half of it, so that the way goes on.
 *
 * @param lengths Change of the parameter in each stretch.
 * @param waits Seconds of all pauses.
 * @param duration Seconds of the whole way, above 0.
 * @returns The seconds of each stretch, and the share of each pause that is left.
 */
export function shortenRuns(
  runs: readonly ITimingRun[],
  lengths: readonly number[],
  waits: number,
  duration: number,
): { readonly parts: number[]; readonly kept: number } {
  const kept: number = waits < duration ? 1 : duration / (2 * waits);
  const weights: readonly number[] = weighRuns(runs, lengths);
  const sum: number = weights.reduce(
    (total: number, weight: number): number => total + weight,
    0,
  );
  return {
    parts: weights.map(
      (weight: number): number => ((duration - kept * waits) * weight) / sum,
    ),
    kept,
  };
}
