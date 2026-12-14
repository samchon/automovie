import type { IAutoMovieViolationCollector } from "@automovie/interface";

/*
 * A present value must be strictly above `limit`.
 */
export function above(
  value: number | null,
  limit: number,
  path: string,
  label: string,
  collector: IAutoMovieViolationCollector,
): void {
  if (value !== null && value <= limit)
    collector.push(
      "range",
      path,
      `${label} must be > ${limit}, but was ${value}`,
      value,
    );
}
