import type { IAutoMovieViolationAppendSink } from "@automovie/interface";

export function positiveSpacing(
  value: number,
  path: string,
  collector: IAutoMovieViolationAppendSink,
): boolean {
  if (value > 0) return true;
  collector.push("range", path, "heightfield spacing must be positive", value);
  return false;
}
