import type { AutoMovieArchetypeStairs } from "../../architecture/building/AutoMovieArchetypeStairs";

/**
 * The occupancy model a flight selected, with the figures it fixes.
 */
export interface IStairsOccupancyModel {
  name: AutoMovieArchetypeStairs.Occupancy | undefined;
  figures: Readonly<
    Partial<Record<AutoMovieArchetypeStairs.Dimension, number>>
  >;
}
