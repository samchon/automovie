import type { IAutoMovieViolationAppendSink } from "@automovie/interface";

/*
 * Report a range whose minimum lies above its maximum.
 */
export function ordered(
  min: number,
  max: number,
  path: string,
  label: string,
  collector: IAutoMovieViolationAppendSink,
): void {
  if (min > max)
    collector.push(
      "range",
      path,
      `${label} must be ordered, but ${min} is above ${max}`,
      { min, max },
    );
}
