import type { IAutoMovieViolationAppendSink } from "@automovie/interface";

/**
 * The counts size the sample lattice and its loops, so they must be integers.
 */
export function dimension(
  value: number,
  path: string,
  collector: IAutoMovieViolationAppendSink,
): boolean {
  if (Number.isSafeInteger(value) && value >= 2) return true;
  collector.push(
    "range",
    path,
    "a heightfield axis needs a safe integer count of at least two",
    value,
  );
  return false;
}
