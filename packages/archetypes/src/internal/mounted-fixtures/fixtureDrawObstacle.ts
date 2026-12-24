import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeObstacle } from "../../models/architecture/structure/AutoMovieArchetypeObstacle";

/**
 * Units of the recorded obstacle dimensions.
 */
export const fixtureDrawObstacle: Readonly<
  Record<AutoMovieArchetypeObstacle.Dimension, AutoMovieModelUnit>
> = {
  length: "m",
  height: "m",
  width: "m",
  top: "m",
  curb: "m",
  lowerFace: "m",
  lowerAngle: "degrees",
  lowerRun: "m",
  tube: "m",
  spacing: "m",
  post: "m",
  base: "m",
  ropeDiameter: "m",
  mass: "kg",
  massPerMetre: "kg/m",
  foot: "m",
  bottomRail: "m",
  picket: "m",
  plate: "m",
  edge: "m",
  sag: "m",
};
