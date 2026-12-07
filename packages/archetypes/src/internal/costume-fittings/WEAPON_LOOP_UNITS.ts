import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeWeaponLoop } from "../../weapons/AutoMovieArchetypeWeaponLoop";

/** Each dimension's unit, which its band and any model's figure for it share. */
export const WEAPON_LOOP_UNITS: Readonly<
  Record<
    AutoMovieArchetypeWeaponLoop.Dimension,
    AutoMovieArchetypeDrawSession.Unit
  >
> = {
  aperture: "m",
  length: "m",
  mass: "kg",
};
