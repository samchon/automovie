import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypePram } from "../../models/vehicles/land/AutoMovieArchetypePram";

/** Each dimension's unit, which its band or limit shares. */
export const PRAM_UNITS: Readonly<
  Record<AutoMovieArchetypePram.Dimension, AutoMovieModelUnit>
> = {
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
