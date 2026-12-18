import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeScubaSet } from "../../models/props/equipment/AutoMovieArchetypeScubaSet";

/** Each dimension's unit, which its band shares. */
export const SCUBA_SET_UNITS: Readonly<
  Record<AutoMovieArchetypeScubaSet.Dimension, AutoMovieModelUnit>
> = {
  length: "m",
  diameter: "m",
  mass: "kg",
};
