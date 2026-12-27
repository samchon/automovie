import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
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
  return fillCells(interval, (from, to): number => {
    const last: number = before;
    before = read(to);
    // Use the extremum already isolated by the motion check, including a shared border.
    return worst !== null && from <= worst && worst <= to ? Math.max(last, before, weight) : Math.max(last, before);
  });
}
