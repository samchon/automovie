import type { IAutoMovieViolationAppendSink } from "@automovie/interface";

/** Check discrete growth and placement limits before allocating the population. */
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
