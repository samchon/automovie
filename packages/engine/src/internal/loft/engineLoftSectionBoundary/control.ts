import type { IAutoMovieLoftSectionBoundaryControls } from "@automovie/interface";

/*
 * Complete fixed-size transformed rows cannot silently select another
 * interpolation law.
 */
export function control(value: IAutoMovieLoftSectionBoundaryControls): boolean {
  return (
    value !== null &&
    value !== undefined &&
    [value.value, value.slope, value.curvature].every(
      (row: number[]): boolean => row.length === 8,
    )
  );
}
