import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeDiscus } from "../../sport/AutoMovieArchetypeDiscus";

/** Each discus dimension's unit. */
export const DISCUS_UNITS: Readonly<
  Record<AutoMovieArchetypeDiscus.Dimension, AutoMovieArchetypeDrawSession.Unit>
> = {
  diameter: "m",
  thickness: "m",
  mass: "kg",
};
