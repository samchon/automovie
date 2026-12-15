import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeJavelin } from "../../sport/equipment/AutoMovieArchetypeJavelin";

/** Each javelin dimension's unit. */
export const JAVELIN_UNITS: Readonly<
  Record<AutoMovieArchetypeJavelin.Dimension, AutoMovieArchetypeDrawSession.Unit>
> = {
  length: "m",
  diameter: "m",
  balance: "m",
  mass: "kg",
};
