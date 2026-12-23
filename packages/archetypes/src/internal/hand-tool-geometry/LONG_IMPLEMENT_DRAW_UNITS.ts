import type { AutoMovieModelUnit } from "@automovie/interface";

import type { LongImplementDrawDimension } from "./LongImplementDrawDimension";

/**
 * Each dimension's unit, which its band and any model's figure for it share.
 */
export const LONG_IMPLEMENT_DRAW_UNITS: Readonly<
  Record<LongImplementDrawDimension, AutoMovieModelUnit>
> = {
  length: "m",
  shaftDiameter: "m",
  upperGripHeight: "m",
  lowerGripHeight: "m",
  edge: "m",
  pollInset: "m",
  headLength: "m",
  headMass: "kg",
  pouchLength: "m",
  pouchWidth: "m",
  width: "m",
  spurSetback: "m",
  gripSetback: "m",
  spurRise: "m",
  spurLength: "m",
  spurWidth: "m",
  loop: "m",
  knot: "m",
  thickness: "m",
  crossbar: "m",
  mass: "kg",
};
