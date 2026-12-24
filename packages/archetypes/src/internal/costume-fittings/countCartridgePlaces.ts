import type { AutoMovieArchetypeHolster } from "../../models/weapons/AutoMovieArchetypeHolster";

/** How many loose cartridges the tins of a box have room for, two in each row. */
export function countCartridgePlaces(
  tins: AutoMovieArchetypeHolster.ITins,
): number {
  return tins.tins.reduce((places, { rows }) => places + 2 * rows, 0);
}
