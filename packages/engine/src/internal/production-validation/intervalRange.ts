import type { IAutoMovieViolationCollector } from "@automovie/interface";

/**
 * Check a scalar's inclusive or exclusive minimum without rewriting it.
 */
export function intervalRange(
  value: number,
  min: number,
  exclusive: boolean,
  path: string,
  label: string,
  out: IAutoMovieViolationCollector,
  max: number = Infinity,
): void {
  if ((exclusive ? value <= min : value < min) || value > max)
    out.push(
      "range",
      path,
      `${label} must be within ${exclusive ? "(" : "["}${min}, ${max === Infinity ? "Infinity" : max}]`,
      value,
    );
}
