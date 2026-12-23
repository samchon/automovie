import type {
  IAutoMovieLoftSectionBoundaryControls,
} from "../../../geometry/loft/IAutoMovieLoftSectionBoundaryControls";


/** Tell whether transformed control rows are complete, of fixed size and representable. */
export function control(value: IAutoMovieLoftSectionBoundaryControls): boolean {
  return [value.value, value.slope, value.curvature].every(
    (row: number[]): boolean =>
      // Transformed boundary controls can overflow binary64 on steep stations.
      row.length === 8 && row.every((v: number): boolean => Math.abs(v) !== Infinity),
  );
}
