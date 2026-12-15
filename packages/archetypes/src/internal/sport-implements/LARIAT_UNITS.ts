import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeLariat } from "../../sport/equipment/AutoMovieArchetypeLariat";

/** Each dimension's unit. */
export const LARIAT_UNITS: Readonly<
  Record<
    AutoMovieArchetypeLariat.Dimension,
    AutoMovieArchetypeDrawSession.Unit
  >
> = {
  length: "m",
  diameter: "m",
  loop: "m",
  spoke: "m",
  mass: "kg",
};
