import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import { CELLS_PER_SECOND } from "./CELLS_PER_SECOND";
import type { IFault } from "./IFault";
import { fillCells } from "./fillCells";

/**
 * Weigh the cells of a fault by reading it at each border of a cell and at its worst second.
 *
 * A cell gets the greatest of what was read in it and at its two borders. So its number is one
 * of the movement and not of how its curves are cut.
 *
 * @param read Gives the miss at a second of the fault, as a count of tolerances.
 */
export function readCells(
  { interval, worst, weight }: Pick<IFault, "interval" | "worst" | "weight">,
  read: (second: number) => number,
): AutoMovieKinematicsBaseChecking.ICells {
  if (interval.start === interval.end)
    return fillCells(interval, (): number => weight);
  let before: number = read(interval.start);
  const { first, weights } = fillCells(interval, (_, to: number): number => {
    const last: number = before;
    before = read(to);
    return Math.max(last, before);
  });
  const cell: number = Math.min(
    Math.max(Math.floor(worst * CELLS_PER_SECOND) - first, 0),
    weights.length - 1,
  );
  weights[cell] = Math.max(weights[cell]!, weight);
  return { first, weights };
}
