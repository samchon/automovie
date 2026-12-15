import type { AutoMovieArchetypeStairs } from "../../architecture/building/AutoMovieArchetypeStairs";

/**
 * Flight widths in metres by occupancy class.
 *
 * `under50` is 0.914 m and is the seedless default. `over50` is 1.118 m.
 */
export const STAIRS_OCCUPANCIES: Readonly<
  Record<
    AutoMovieArchetypeStairs.Occupancy,
    Readonly<Partial<Record<AutoMovieArchetypeStairs.Dimension, number>>>
  >
> = {
  under50: { width: 0.914 },
  over50: { width: 1.118 },
};
