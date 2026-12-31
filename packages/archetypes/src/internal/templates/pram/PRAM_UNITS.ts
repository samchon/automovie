import type { AutoMovieModelUnit } from "@automovie/interface";

import type { PramDimension } from "./PramDimension";

export const PRAM_UNITS: Readonly<Record<PramDimension, AutoMovieModelUnit>> = {
  length: "m",
  width: "m",
  handleHeight: "m",
  frontWheelDiameter: "m",
  rearWheelDiameter: "m",
  wheelWidth: "m",
  mass: "kg",
  clearance: "m",
  depth: "m",
  floor: "m",
  reach: "m",
  grip: "m",
  wall: "m",
  tyreDepth: "m",
  wheelRim: "m",
  spokeDiameter: "m",
  castorTrail: "m",
};
