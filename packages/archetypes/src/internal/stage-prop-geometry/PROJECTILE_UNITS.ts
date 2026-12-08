import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeProjectile } from "../../weapons/AutoMovieArchetypeProjectile";

/** Each dimension's unit, which its band and any model's figure for it share. */
export const PROJECTILE_UNITS: Readonly<
  Record<
    AutoMovieArchetypeProjectile.Dimension,
    AutoMovieArchetypeDrawSession.Unit
  >
> = {
  diameter: "m",
  length: "m",
  head: "m",
  headWidth: "m",
  gravity: "",
  mass: "kg",
};
