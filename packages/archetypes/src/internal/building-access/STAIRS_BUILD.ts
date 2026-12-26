import type { AutoMovieArchetypeStairs } from "../../models/architecture/building/AutoMovieArchetypeStairs";

/**
 * The least place the accessibility standard gives a stair's rail: 1 1/2 in
 * (38 mm) of clearance and, at the top of the flight, 12 in (305 mm) of level run
 * over the landing from the nosing there.
 *
 * @reference [2010 ADA Standards 505.5 and 505.10.2](https://www.access-board.gov/ada/chapter/ch05/):
 *   handrail clearance and extensions on stairs.
 */
export const STAIRS_BUILD: AutoMovieArchetypeStairs.IBuild = {
  clearance: 0.038,
  extension: 0.305,
};
