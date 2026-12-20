import type { IAutoMovieViolationAppendSink } from "@automovie/interface";

/** Check a finite planting parameter with an open or closed lower endpoint. */
export function validatePlantingNumeric(
  out: IAutoMovieViolationAppendSink,
  path: string,
  label: string,
  value: number,
  min: number,
  exclusive: boolean,
  max: number,
): void {
  if (!Number.isFinite(value) || (exclusive ? value <= min : value < min) || value > max)
    out.push(
      "range",
      path,
      `${label} must be within ${exclusive ? "(" : "["}${min}, ${max}]`,
      value,
    );
}
