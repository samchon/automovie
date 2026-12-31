import type { AutoMovieModelUnit } from "@automovie/interface";

import type { SmokingPropDrawDimension } from "./SmokingPropDrawDimension";

/**
 * Each dimension's unit, which its band and any model's figure for it share.
 */
export const SMOKING_PROP_DRAW_UNITS: Readonly<
  Record<SmokingPropDrawDimension, AutoMovieModelUnit>
> = {
  length: "m",
  diameter: "m",
  width: "m",
  filter: "m",
  pinch: "",
  wheelDiameter: "m",
  wheelWidth: "m",
  buttonDepth: "m",
  buttonHeight: "m",
  buttonTravel: "m",
  flameHeight: "m",
  mass: "kg",
};
