import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeWeaponRack } from "../../models/weapons/AutoMovieArchetypeWeaponRack";

/** Each dimension's unit, which its band and any model's figure for it share. */
export const WEAPON_RACK_UNITS: Readonly<
  Record<AutoMovieArchetypeWeaponRack.Dimension, AutoMovieModelUnit>
> = {
  width: "m",
  depth: "m",
  height: "m",
  mass: "kg",
};
