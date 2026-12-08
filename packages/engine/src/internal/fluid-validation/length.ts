import type { IAutoMovieViolationCollector } from "@automovie/interface";

/**
 * Compare actual length with the computed cell count, appending at most one
 * finding even for an unusable count; no array is traversed or resized here.
 */
export function length(
  out: IAutoMovieViolationCollector,
  path: string,
  label: string,
  actual: number,
  cells: number,
): void {
  if (actual !== cells)
    out.push(
      "type",
      path,
      `${label} must hold exactly one value per cell (${cells}), but held ${actual}`,
      actual,
    );
}
