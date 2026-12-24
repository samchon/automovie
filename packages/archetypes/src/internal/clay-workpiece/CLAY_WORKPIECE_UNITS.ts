import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeClayWorkpiece } from "../../models/props/household/AutoMovieArchetypeClayWorkpiece";

/** Units of the clay measurements. */
export const CLAY_WORKPIECE_UNITS: Readonly<
  Record<AutoMovieArchetypeClayWorkpiece.Dimension, AutoMovieModelUnit>
> = {
  baseDiameter: "m",
  bellyDiameter: "m",
  rimDiameter: "m",
  floorDiameter: "m",
  hollowDiameter: "m",
  mouthDiameter: "m",
  height: "m",
  floorThickness: "m",
  mass: "kg",
};
