import type { AutoMovieArchetypeRamp } from "../../models/architecture/structure/AutoMovieArchetypeRamp";

/**
 * The build of a ramp: the landing and the level run of a rail are the least
 * the accessibility standard takes (405.7.3 and 505.10.1, 305 mm). The posts'
 * spacing is an estimate.
 */
export const RAMP_BUILD: AutoMovieArchetypeRamp.IBuild = {
  landing: 1.525,
  extension: 0.305,
  posts: 1.8,
};
