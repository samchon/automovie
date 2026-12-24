import type { AutoMovieArchetypeRamp } from "../../models/architecture/structure/AutoMovieArchetypeRamp";
import { RAMP_LANDING } from "./RAMP_LANDING";

/**
 * The build of a ramp: the landing and the level run of a rail are the least the
 * accessibility standard takes (405.7.3 and 505.10.1, 305 mm). The posts'
 * spacing is authored.
 */
export const RAMP_BUILD: AutoMovieArchetypeRamp.IBuild = {
  color: "#b9b4a8",
  railColor: "#55595f",
  landing: RAMP_LANDING,
  extension: 0.305,
  posts: 1.8,
};
