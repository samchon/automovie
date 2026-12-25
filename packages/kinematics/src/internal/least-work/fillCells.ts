import type { IAutoMovieMotionInterval } from "@automovie/interface";

import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import { CELLS_PER_SECOND } from "./CELLS_PER_SECOND";

/**
 * Weigh each cell that a time touches. One second alone lies in one cell.
 *
 * @param weigh Gives the miss in the part of a cell that lies in the time, as a count of
 *   tolerances. The parts are asked in order.
 */
export function fillCells(
  { start, end }: IAutoMovieMotionInterval,
  weigh: (from: number, to: number) => number,
): AutoMovieKinematicsBaseChecking.ICells {
  const first: number = Math.floor(start * CELLS_PER_SECOND);
  const count: number = Math.max(1, Math.ceil(end * CELLS_PER_SECOND) - first);
  const weights: Float64Array = new Float64Array(count);
  for (let index: number = 0; index < count; ++index) {
    const from: number = Math.min(
      Math.max(start, (first + index) / CELLS_PER_SECOND),
      end,
    );
    weights[index] =
      weigh(from, Math.max(from, Math.min(end, (first + index + 1) / CELLS_PER_SECOND)));
  }
  return { first, weights };
}
