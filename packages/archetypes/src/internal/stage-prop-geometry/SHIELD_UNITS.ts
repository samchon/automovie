import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeShield } from "../../models/weapons/AutoMovieArchetypeShield";

/** Each shield dimension's unit. */
export const SHIELD_UNITS: Readonly<
  Record<AutoMovieArchetypeShield.Dimension, AutoMovieModelUnit>
> = {
  diameter: "m",
  mass: "kg",
};
