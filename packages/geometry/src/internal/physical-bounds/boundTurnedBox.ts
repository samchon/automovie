import type { IAutoMoviePhysicalShapeBounds } from "@automovie/interface";

/** Bound a box about its centre, given by its half extents and the rows of its rotation matrix. */
export function boundTurnedBox(
  matrix: Float64Array,
  cx: number,
  cy: number,
  cz: number,
  hx: number,
  hy: number,
  hz: number,
): IAutoMoviePhysicalShapeBounds.IResult {
  const ex: number =
    Math.abs(matrix[0]!) * hx +
    Math.abs(matrix[1]!) * hy +
    Math.abs(matrix[2]!) * hz;
  const ey: number =
    Math.abs(matrix[3]!) * hx +
    Math.abs(matrix[4]!) * hy +
    Math.abs(matrix[5]!) * hz;
  const ez: number =
    Math.abs(matrix[6]!) * hx +
    Math.abs(matrix[7]!) * hy +
    Math.abs(matrix[8]!) * hz;
  return {
    min: { x: cx - ex, y: cy - ey, z: cz - ez },
    max: { x: cx + ex, y: cy + ey, z: cz + ez },
  };
}
