import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeBalancePole } from "../../gym/AutoMovieArchetypeBalancePole";

/** Each dimension's unit. */
export const BALANCE_POLE_UNITS: Readonly<
  Record<
    AutoMovieArchetypeBalancePole.Dimension,
    AutoMovieArchetypeDrawSession.Unit
  >
> = {
  length: "m",
  diameter: "m",
  grip: "m",
  mass: "kg",
};
