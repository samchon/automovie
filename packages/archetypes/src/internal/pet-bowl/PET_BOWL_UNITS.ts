import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypePetBowl } from "../../models/props/household/AutoMovieArchetypePetBowl";

/** Units of the pet-bowl and food-scoop measurements. */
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
  mass: "kg",
};
