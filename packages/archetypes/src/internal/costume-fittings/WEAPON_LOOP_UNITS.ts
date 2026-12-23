import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeWeaponLoop } from "../../models/weapons/AutoMovieArchetypeWeaponLoop";

/** Each dimension's unit, which its band and any model's figure for it share. */
export const WEAPON_LOOP_UNITS: Readonly<
  Record<AutoMovieArchetypeWeaponLoop.Dimension, AutoMovieModelUnit>
> = {
  aperture: "m",
  length: "m",
  wall: "m",
  strap: "m",
  strapWidth: "m",
  mass: "kg",
  passes: "m",
};
