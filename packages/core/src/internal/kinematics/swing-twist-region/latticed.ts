import { powBinary64 } from "../../binary64/binary64Operations";
import { COVERED } from "./COVERED";
import { HALVINGS } from "./HALVINGS";
import { SCAN } from "./SCAN";

/**
 * Place the scan's own answer on a ray from the closed form; null if unplaced.
 *
 * The scan's answer is the farthest point of the `SCAN / 2 ** HALVINGS`
 * lattice above its last inside grid step that is inside with the next one
 * outside. The closed form (`ISwingTwistReachBound`) gives the grid step
 * `cell`, coverage from `COVERED` before it, and the interval end `ended`.
 * The point is sought downward from `ended` by doubling steps and a lattice
 * bisection, each read off the scan's own test, so the answer is the scan's.
 */
export function latticed(
  inside: (swing: number) => boolean,
  cell: number,
  covered: number | null,
  ended: number | null,
): number | null {
  const cells: number = powBinary64(2, HALVINGS);
  if (
    covered === null ||
    ended === null ||
    cell <= 0 ||
    covered + COVERED > cell ||
    ended < cell
  )
    return null;
  if (!inside(cell)) return null;

  // The lattice point known outside: the first past the interval's end, or
  // the cell's top, which the scan takes as outside without reading it.
  let high: number = Math.min(
    cells,
    Math.floor((ended - cell) / (SCAN / cells)) + 1,
  );
  let low: number = 0;
  for (let back: number = 1; high - back > low; back *= 2) {
    if (inside(cell + (high - back) * (SCAN / cells))) {
      low = high - back;
      break;
    }
    high -= back;
  }
  while (high - low > 1) {
    const middle: number = Math.floor((low + high) / 2);
    if (inside(cell + middle * (SCAN / cells))) low = middle;
    else high = middle;
  }
  return cell + low * (SCAN / cells);
}
