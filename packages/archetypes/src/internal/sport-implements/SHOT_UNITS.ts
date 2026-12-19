import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeShot } from "../../models/sport/equipment/AutoMovieArchetypeShot";

/** Each shot dimension's unit. */
export const SHOT_UNITS: Readonly<
  Record<AutoMovieArchetypeShot.Dimension, AutoMovieModelUnit>
> = {
  diameter: "m",
  mass: "kg",
};
