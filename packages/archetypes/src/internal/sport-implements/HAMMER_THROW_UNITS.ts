import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeHammerThrow } from "../../sport/equipment/AutoMovieArchetypeHammerThrow";

/** Each hammer dimension's unit. */
export const HAMMER_THROW_UNITS: Readonly<
  Record<
    AutoMovieArchetypeHammerThrow.Dimension,
    AutoMovieArchetypeDrawSession.Unit
  >
> = {
  length: "m",
  diameter: "m",
  mass: "kg",
};
