import type { AutoMovieModelUnit } from "@automovie/interface";

import type { IMobilityAidInputs } from "./IMobilityAidInputs";


/** Each dimension's unit, which its band and any model's figure for it share. */
export const MOBILITY_AID_UNITS: Readonly<
  Record<IMobilityAidInputs.Dimension, AutoMovieModelUnit>
> = {
  handleLength: "m",
  handleDiameter: "m",
  wheelWidth: "m",
  wheelDiameter: "m",
  height: "m",
  diameter: "m",
  width: "m",
  depth: "m",
  mass: "kg",
};
