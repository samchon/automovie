import type {
  IAutoMovieModelShapePattern,
  IAutoMovieVector2,
  IAutoMovieVector3,
} from "@automovie/interface";

import { latticeShift } from "./latticeShift";

/**
 * The places of a lattice, row by row.
 *
 * Over an area these are all the places whose element can meet it. An element that
 * stands at `p` meets a point `q` of the area with its own point `e` where
 * `p = q - e`. In the coordinates of the two steps both `q` and `e` lie between
 * the extremes of their corners, so `p` lies between the differences of them.
 */
export function latticePlaces(
  { step, row, shifts = [0], fill }: IAutoMovieModelShapePattern.ILattice,
  area: readonly IAutoMovieVector2[],
  element: readonly IAutoMovieVector2[],
): IAutoMovieVector3[] {
  if (!shifts.length)
    throw new RangeError("A lattice that moves its rows needs at least one shift");
  // Reject infinite lattice steps or shifts before multiplying coordinates.
  if (
    [step.x, step.y, step.z, row.x, row.y, row.z].every((v: number): boolean => Math.abs(v) < Infinity) &&
    shifts.every((v: number): boolean => Math.abs(v) < Infinity)
  ) {
    // Bounded steps and shifts.
  } else
    throw new RangeError("A lattice needs finite steps and shifts");
  let rows: readonly [number, number];
  let columns: (shift: number) => readonly [number, number];
  if ("outline" in fill) {
    const determinant: number = step.x * row.y - step.y * row.x;
    // Step-by-row determinant can overflow binary64.
    if (determinant !== 0 && Math.abs(determinant) < Infinity) {
      // Non-degenerate lattice basis.
    } else
      throw new RangeError("Rows that cover an area lie side by side, so the step and the row differ in direction");
    const span = (
      read: (p: IAutoMovieVector2) => number,
    ): readonly [number, number] => {
      let [low, high] = [Infinity, -Infinity];
      for (const p of area)
        [low, high] = [Math.min(low, read(p)), Math.max(high, read(p))];
      let [least, most] = [Infinity, -Infinity];
      for (const p of element)
        [least, most] = [Math.min(least, read(p)), Math.max(most, read(p))];
      return [low - most, high - least];
    };
    const along = span((p) => (p.x * row.y - p.y * row.x) / determinant);
    const across = span((p) => (step.x * p.y - step.y * p.x) / determinant);
    rows = [Math.ceil(across[0]), Math.floor(across[1])];
    columns =
      (shift) => [Math.ceil(along[0] - shift), Math.floor(along[1] - shift)];
    // A short interval far from the origin can begin where adding one no longer advances.
    if (!rows.every(Number.isSafeInteger) ||
        shifts.some((shift) => !columns(shift).every(Number.isSafeInteger)))
      throw new RangeError("Lattice row and column indices must be safe integers");
    // A row holds at most one place more than the span has steps.
    admit(rows[1] - rows[0] + 1, Math.floor(along[1] - along[0]) + 1);
  } else {
    if (
      ![fill.rows, fill.columns].every((n: number): boolean => Number.isSafeInteger(n) && n > 0)
    )
      throw new RangeError("A lattice needs a positive whole number of rows and columns");
    admit(fill.rows, fill.columns);
    rows = [0, fill.rows - 1];
    columns = () => [0, fill.columns - 1];
  }
  const places: IAutoMovieVector3[] = [];
  for (let r: number = rows[0]; r <= rows[1]; ++r) {
    const shift: number = latticeShift(shifts, r);
    const [first, last] = columns(shift);
    for (let c: number = first; c <= last; ++c) {
      const t: number = c + shift;
      const x: number = t * step.x + r * row.x;
      const y: number = t * step.y + r * row.y;
      const z: number = t * step.z + r * row.z;
      // Lattice coordinate products and sums can overflow binary64.
      if (Math.abs(x) < Infinity && Math.abs(y) < Infinity && Math.abs(z) < Infinity)
        places.push({ x, y, z });
      else
        throw new RangeError("Lattice positions must be finite");
    }
  }
  return places;

  function admit(rows: number, columns: number): void {
    // Steps far shorter than the area can ask for more places than an array holds.
    if (!Number.isSafeInteger(rows * columns) || rows * columns >= 0xffffffff)
      throw new RangeError("The lattice has more places than can be listed");
  }
}
