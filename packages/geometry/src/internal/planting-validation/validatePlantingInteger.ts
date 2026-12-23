import type { IAutoMovieViolationAppendSink } from "@automovie/interface";

/** Check a whole number and its range before anything is counted by it. */
export function validatePlantingInteger(
  out: IAutoMovieViolationAppendSink,
  path: string,
  label: string,
  value: number,
  min: number,
  max: number,
): void {
  if (!Number.isSafeInteger(value) || value < min || value > max)
    out.push("type", path, `${label} must be an integer within [${min}, ${max}]`, value);
}
