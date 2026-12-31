import type { AutoMovieBernsteinGrid64 } from "@automovie/interface";

import { roundingBound } from "../../scalar-arithmetic/roundingBound";

/**
 * Bound the rounding between bicubic patches and the corners published for their halved cells.
 *
 * A halving rounds a coordinate by at most six half units of the largest one, for the cell
 * and for its corners. Evaluating and scaling a corner, or restricting a boundary curve to
 * it, stays within 128. The controls are read at the first question.
 *
 * @param grids Control grids of the patches before any halving.
 * @returns A reader of the bound by the number of halvings that made a cell.
 */
export function prepareBicubicRounding64(
  grids: readonly AutoMovieBernsteinGrid64[],
): (halvings: number) => number {
  let reach: number | undefined;
  return (halvings: number): number => {
    if (reach === undefined) {
      reach = 0;
      for (const grid of grids)
        for (const row of grid)
          for (const point of row)
            reach = Math.max(
              reach,
              Math.abs(point[0]),
              Math.abs(point[1]),
              Math.abs(point[2]),
            );
    }
    return roundingBound(24 * halvings + 128, reach);
  };
}
