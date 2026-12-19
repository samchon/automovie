import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeLongGun } from "../../models/weapons/AutoMovieArchetypeLongGun";

/** Each dimension's unit, which its band and any model's figure for it share. */
export const LONG_GUN_UNITS: Readonly<
  Record<AutoMovieArchetypeLongGun.Dimension, AutoMovieModelUnit>
> = {
  length: "m",
  barrel: "m",
  lengthOfPull: "m",
  travel: "m",
  sightHeight: "m",
  ball: "m",
  mass: "kg",
};
