import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeInhaler } from "../../models/props/equipment/AutoMovieArchetypeInhaler";

/** Each inhaler dimension's unit. */
export const INHALER_UNITS: Readonly<
  Record<AutoMovieArchetypeInhaler.Dimension, AutoMovieModelUnit>
> = {
  height: "m",
  reach: "m",
  width: "m",
  travel: "m",
  mass: "kg",
};
