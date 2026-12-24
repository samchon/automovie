import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeCello } from "../../models/music/AutoMovieArchetypeCello";

/** Units of the cello and bow measurements. */
export const CELLO_UNITS: Readonly<
  Record<AutoMovieArchetypeCello.Dimension, AutoMovieModelUnit>
> = {
  bodyLength: "m",
  lowerBout: "m",
  waist: "m",
  upperBout: "m",
  bodyDepth: "m",
  bodyStop: "m",
  neckLength: "m",
  neckWidth: "m",
  endpinLength: "m",
  boardLength: "m",
  projection: "m",
  bridgeHeight: "m",
  stringSpacing: "m",
  length: "m",
  stickDiameter: "m",
  hairDrop: "m",
  frogLength: "m",
  mass: "kg",
};
