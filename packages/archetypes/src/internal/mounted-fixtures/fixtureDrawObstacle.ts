import type { AutoMovieModelUnit } from "@automovie/interface";

import type { ObstacleDimension } from "./ObstacleDimension";

/**
 * Units of the recorded obstacle dimensions.
 */
export const fixtureDrawObstacle: Readonly<
  Record<ObstacleDimension, AutoMovieModelUnit>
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
