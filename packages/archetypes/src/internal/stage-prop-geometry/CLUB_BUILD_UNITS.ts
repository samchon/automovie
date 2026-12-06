import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeClub } from "../../weapons/AutoMovieArchetypeClub";

/**
 * The retained dimension units.
 */
export const CLUB_BUILD_UNITS: Readonly<
  Record<AutoMovieArchetypeClub.Dimension, AutoMovieArchetypeDrawSession.Unit>
> = {
  length: "m",
  diameter: "m",
  handleDiameter: "m",
  mass: "kg",
};
