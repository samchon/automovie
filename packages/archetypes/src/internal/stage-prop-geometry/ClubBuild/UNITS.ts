import { AutoMovieArchetypeDrawSession } from "../../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeClub } from "../../../weapons/AutoMovieArchetypeClub";

/**
 * The retained dimension units.
 */
export const UNITS: Readonly<
  Record<AutoMovieArchetypeClub.Dimension, AutoMovieArchetypeDrawSession.Unit>
> = {
  length: "m",
  diameter: "m",
  handleDiameter: "m",
  mass: "kg",
};
