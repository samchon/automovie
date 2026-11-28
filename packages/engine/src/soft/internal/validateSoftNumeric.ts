import type { IAutoMovieViolationAppendSink } from "@automovie/interface";

/*
 * Append a range violation for an open/closed interval failure.
 */
export function validateSoftNumeric(
  out: IAutoMovieViolationAppendSink,
  path: string,
  label: string,
  value: number,
  min: number,
  exclusive: boolean,
  max: number,
): void {
  if ((exclusive ? value <= min : value < min) || value > max)
    out.push(
      "range",
      path,
      `${label} must be within ${exclusive ? "(" : "["}${min}, ${max}]`,
      value,
    );
}
