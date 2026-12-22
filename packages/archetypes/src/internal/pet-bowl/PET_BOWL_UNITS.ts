import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypePetBowl } from "../../models/props/household/AutoMovieArchetypePetBowl";

/** Units of the pet-bowl, food-scoop and food-bag measurements. */
export const PET_BOWL_UNITS: Readonly<
  Record<AutoMovieArchetypePetBowl.Dimension, AutoMovieModelUnit>
> = {
  baseDiameter: "m",
  rimDiameter: "m",
  floorDiameter: "m",
  height: "m",
  wallThickness: "m",
  floorThickness: "m",
  footHeight: "m",
  cupDiameter: "m",
  cupBaseDiameter: "m",
  cupDepth: "m",
  handleLength: "m",
  handleWidth: "m",
  handleThickness: "m",
  bagWidth: "m",
  bagDepth: "m",
  bagHeight: "m",
  fill: "m",
  mass: "kg",
};
