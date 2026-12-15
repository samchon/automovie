import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeVaultingPole } from "../../sport/equipment/AutoMovieArchetypeVaultingPole";

/** Each vaulting pole dimension's unit, which its band and any model's figure share. */
export const VAULTING_POLE_UNITS: Readonly<
  Record<
    AutoMovieArchetypeVaultingPole.Dimension,
    AutoMovieArchetypeDrawSession.Unit
  >
> = {
  length: "m",
  diameter: "m",
  hold: "m",
  spacing: "m",
  mass: "kg",
  rating: "kg",
};
