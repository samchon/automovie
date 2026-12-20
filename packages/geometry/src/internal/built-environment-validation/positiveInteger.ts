import type { IAutoMovieViolationAppendSink } from "@automovie/interface";

export function positiveInteger(
  value: number,
  path: string,
  label: string,
  collector: IAutoMovieViolationAppendSink,
): void {
  if (value <= 0)
    collector.push(
      "range",
      path,
      `${label} must be an integer > 0, but was ${value}`,
      value,
    );
}
