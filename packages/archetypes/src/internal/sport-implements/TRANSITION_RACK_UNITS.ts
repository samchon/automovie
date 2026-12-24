import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeTransitionRack } from "../../models/sport/equipment/AutoMovieArchetypeTransitionRack";

/** Units of each transition rack dimension. */
export const TRANSITION_RACK_UNITS: Readonly<
  Record<AutoMovieArchetypeTransitionRack.Dimension, AutoMovieModelUnit>
> = {
  length: "m",
  height: "m",
  barDiameter: "m",
  legDiameter: "m",
  spread: "m",
  mass: "kg",
};
