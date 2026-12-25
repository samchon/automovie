import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * Write the weights of the four corners of a cell whose mean is a place. They sum up to 1, and all are above 0 inside.
 *
 * @param at First of its four point numbers in `cells`.
 * @returns Whether the cell has a volume. Without one it has no weights.
 */
export function weighTetrahedron(
  places: Float64Array,
  cells: Uint32Array,
  at: number,
  { x, y, z }: IAutoMovieVector3,
  out: Float64Array,
): boolean {
  const o: number = 3 * cells[at]!;
  const arm = (corner: number, axis: number): number => places[3 * cells[at +
    corner]! +
    axis]! -
    places[o +
    axis]!;
  const ax: number = arm(1, 0), ay: number = arm(1, 1), az: number = arm(1, 2);
  const bx: number = arm(2, 0), by: number = arm(2, 1), bz: number = arm(2, 2);
  const cx: number = arm(3, 0), cy: number = arm(3, 1), cz: number = arm(3, 2);
  const px: number = x -
    places[o]!, py: number = y -
    places[o +
    1]!, pz: number = z -
    places[o +
    2]!;
  const volume: number = ax * (by * cz -
    bz * cy) +
    ay * (bz * cx -
    bx * cz) +
    az * (bx * cy -
    by * cx);
  if (volume === 0) return false;
  out[1] =
    (px * (by * cz -
    bz * cy) +
    py * (bz * cx -
    bx * cz) +
    pz * (bx * cy -
    by * cx)) / volume;
  out[2] =
    (px * (cy * az -
    cz * ay) +
    py * (cz * ax -
    cx * az) +
    pz * (cx * ay -
    cy * ax)) / volume;
  out[3] =
    (px * (ay * bz -
    az * by) +
    py * (az * bx -
    ax * bz) +
    pz * (ax * by -
    ay * bx)) / volume;
  out[0] = 1 - out[1] - out[2] - out[3];
  return true;
}
