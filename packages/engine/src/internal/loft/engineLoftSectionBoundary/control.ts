import type { IAutoMovieLoftSectionBoundaryControls } from "@automovie/interface";

/** Tell whether transformed control rows are complete, of fixed size and finite. */
export function control(value: IAutoMovieLoftSectionBoundaryControls): boolean {
  return [value.value, value.slope, value.curvature].every(
    (row: number[]): boolean =>
      row.length === 8 && row.every((v: number): boolean => Number.isFinite(v)),
  );
}
