import type { IAutoMovieLoftSectionBoundaryControls } from "@automovie/interface";

/** Tell whether transformed control rows are complete and of fixed size. */
export function control(value: IAutoMovieLoftSectionBoundaryControls): boolean {
  return (
    value !== null &&
    value !== undefined &&
    [value.value, value.slope, value.curvature].every(
      (row: number[]): boolean => row.length === 8,
    )
  );
}
