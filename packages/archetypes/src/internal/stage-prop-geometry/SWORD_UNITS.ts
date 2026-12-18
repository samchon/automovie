import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeSword } from "../../models/weapons/AutoMovieArchetypeSword";

/** Each dimension's unit, which its band and any model's figure for it share. */
export const SWORD_UNITS: Readonly<
  Record<AutoMovieArchetypeSword.Dimension, AutoMovieModelUnit>
> = {
  bladeLength: "m",
  bladeWidth: "m",
  hiltLength: "m",
  balance: "m",
  mass: "kg",
};
