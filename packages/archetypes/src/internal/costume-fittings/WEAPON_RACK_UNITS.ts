import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeWeaponRack } from "../../weapons/AutoMovieArchetypeWeaponRack";

/** Each dimension's unit, which its band and any model's figure for it share. */
export const WEAPON_RACK_UNITS: Readonly<
  Record<
    AutoMovieArchetypeWeaponRack.Dimension,
    AutoMovieArchetypeDrawSession.Unit
  >
> = {
  width: "m",
  depth: "m",
  height: "m",
  mass: "kg",
};
