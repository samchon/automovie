import type { AutoMovieArchetypeStairs } from "../../models/architecture/building/AutoMovieArchetypeStairs";

/**
 * The least place the accessibility standard gives a stair's rail: 1 1/2 in
 * (38 mm) of clearance (505.5) and 12 in (305 mm) of level run past the last
 * nosing (505.10.2).
 */
export const STAIRS_BUILD: AutoMovieArchetypeStairs.IBuild = {
  clearance: 0.038,
  extension: 0.305,
};
