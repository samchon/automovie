import type { IAutoMovieMotionInterval } from "@automovie/interface";

import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import { CELLS_PER_SECOND } from "./CELLS_PER_SECOND";

/**
 * Project an established violation onto the common comparison grid of ICells.
 *
 * @param weigh Gives the miss in the part of a cell that lies in the time, as a count of
 *   tolerances. The parts are asked in order.
 */
export function fillCells(
  { start, end }: IAutoMovieMotionInterval,
  weigh: (from: number, to: number) => number,
): AutoMovieKinematicsBaseChecking.ICells {
  // Multiplication can round a neighbouring time onto a border. Compare the
  // original seconds with the same borders that will be handed to the reader.
  let first: number = Math.floor(start * CELLS_PER_SECOND);
  if (first / CELLS_PER_SECOND > start) --first;
  else if ((first + 1) / CELLS_PER_SECOND <= start) ++first;
  let past: number = Math.ceil(end * CELLS_PER_SECOND);
  if (past / CELLS_PER_SECOND < end) ++past;
  else if ((past - 1) / CELLS_PER_SECOND >= end) --past;
  const count: number = Math.max(1, past - first);
  const weights: Float64Array = new Float64Array(count);
  let from: number = start;
  for (let index: number = 0; index < count; ++index) {
    const to: number = index + 1 === count
      ? end
      : Math.max(from, Math.min(end, (first + index + 1) / CELLS_PER_SECOND));
    weights[index] = weigh(from, to);
    from = to;
  }
  return { first, weights };
}
