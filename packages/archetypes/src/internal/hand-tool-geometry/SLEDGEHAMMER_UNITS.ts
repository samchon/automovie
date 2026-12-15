import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeSledgehammer } from "../../props/equipment/AutoMovieArchetypeSledgehammer";

/** Each sledgehammer dimension's unit. */
export const SLEDGEHAMMER_UNITS: Readonly<
  Record<
    AutoMovieArchetypeSledgehammer.Dimension,
    AutoMovieArchetypeDrawSession.Unit
  >
> = {
  length: "m",
  head: "m",
  headMass: "kg",
  mass: "kg",
};
