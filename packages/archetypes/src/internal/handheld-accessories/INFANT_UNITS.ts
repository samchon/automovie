import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeInfant } from "../../props/equipment/AutoMovieArchetypeInfant";

/** Units of each dimension. */
export const INFANT_UNITS: Readonly<
  Record<AutoMovieArchetypeInfant.Dimension, AutoMovieArchetypeDrawSession.Unit>
> = {
  length: "m",
  head: "m",
  mass: "kg",
};
