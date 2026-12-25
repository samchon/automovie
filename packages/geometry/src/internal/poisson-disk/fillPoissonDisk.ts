import type { IAutoMovieVector2 } from "@automovie/interface";

import type { IGrowPoissonDiskProps } from "./IGrowPoissonDiskProps";
import type { preparePoissonGrid } from "./preparePoissonGrid";

/**
 * Add random points where a rectangle still has room, until it holds the count or
 * no open square is left.
 *
 * Ebeida, Mitchell, Patney, Davidson and Owens 2012, "A Simple Algorithm for
 * Maximal Poisson-Disk Sampling in High Dimensions": the squares that no point's
 * disk covers are kept, darts are thrown into them alone, and those still
 * uncovered are quartered for the next round. All squares of a round have one
 * size, so a dart is spread evenly over the places that may be open.
 *
 * @param grid The points' cells, whose diagonal is the least distance.
 */
export function fillPoissonDisk(
  props: IGrowPoissonDiskProps,
  grid: ReturnType<typeof preparePoissonGrid>,
): void {
  const { min, max, points, draw, count = Infinity } = props;
  let side: number = grid.cell;
  // Least corners of the open squares, `x` and `y` in turn.
  let open: number[] = [];
  const keep = (list: number[], x: number, y: number): void => {
    if (x > max.x || y > max.y) return;
    // The square's middle and half its sides within the rectangle.
    const halfX: number = (Math.min(x + side, max.x) - x) / 2;
    const halfY: number = (Math.min(y + side, max.y) - y) / 2;
    if (!grid.covers({ x: x + halfX, y: y + halfY }, halfX, halfY, points))
      list.push(x, y);
  };
  for (let j: number = 0; j < grid.rows; ++j)
    for (let i: number = 0; i < grid.columns; ++i)
      keep(open, min.x + i * side, min.y + j * side);
  for (
    let round: number = 0;
    round <= HALVINGS && open.length > 0 && points.length < count;
    ++round
  ) {
    const darts: number = Math.ceil(DARTS * open.length / 2);
    for (let k: number = 0; k < darts && points.length < count; ++k) {
      const at: number = 2 * Math.floor(draw() * (open.length / 2));
      const dart: IAutoMovieVector2 = {
        x: open[at]! + draw() * (Math.min(open[at]! + side, max.x) - open[at]!),
        y: open[at + 1]! + draw() * (Math.min(open[at + 1]! + side, max.y) - open[at + 1]!),
      };
      if (!grid.free(dart, points)) continue;
      grid.add(dart, points.length);
      points.push(dart);
    }
    side /= 2;
    const next: number[] = [];
    // A side without length is not halved.
    const across: readonly number[] = max.x > min.x ? [0, side] : [0];
    const along: readonly number[] = max.y > min.y ? [0, side] : [0];
    for (let at: number = 0; at < open.length; at += 2)
      for (const y of along)
        for (const x of across) keep(next, open[at]! + x, open[at + 1]! + y);
    open = next;
  }
}

/**
 * Halvings of a square before an uncovered place in it is left open.
 *
 * Around a place where the disks of three points nearly meet, no single disk ever
 * covers a square, so the search needs an end. After ten halvings a square is
 * under a thousandth of the distance wide.
 */
const HALVINGS: number = 10;

/**
 * Darts thrown for each square between two halvings, as published for the plane.
 */
const DARTS: number = 0.6;
