import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeSword } from "../../weapons/AutoMovieArchetypeSword";

/** Each dimension's unit, which its band and any model's figure for it share. */
export const SWORD_UNITS: Readonly<
  Record<
    AutoMovieArchetypeSword.Dimension,
    AutoMovieArchetypeDrawSession.Unit
  >
> = {
  bladeLength: "m",
  bladeWidth: "m",
  hiltLength: "m",
  balance: "m",
  mass: "kg",
};
