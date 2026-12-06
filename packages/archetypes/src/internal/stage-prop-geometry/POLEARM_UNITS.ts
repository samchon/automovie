import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypePolearm } from "../../weapons/AutoMovieArchetypePolearm";

/** Each polearm dimension's unit. */
export const POLEARM_UNITS: Readonly<
  Record<AutoMovieArchetypePolearm.Dimension, AutoMovieArchetypeDrawSession.Unit>
> = {
  length: "m",
  headLength: "m",
  headWidth: "m",
  headMass: "kg",
  diameter: "m",
  mass: "kg",
};
