import type { IAutoMovieViolationCollector } from "@automovie/interface";

/**
 * Append one range finding and overshoot when an actual collection length
 * exceeds its named budget; constant scalar work leaves the collection
 * unchanged.
 */
export function count(
  out: IAutoMovieViolationCollector,
  path: string,
  label: string,
  actual: number,
  budget: number,
): void {
  if (actual > budget)
    out.push(
      "range",
      path,
      `a fluid domain may declare at most ${budget} ${label}, but declared ${actual}`,
      actual,
      actual - budget,
    );
}
