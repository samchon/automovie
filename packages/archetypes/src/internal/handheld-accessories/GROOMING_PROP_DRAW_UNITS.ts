import type { AutoMovieModelUnit } from "@automovie/interface";

import type { GroomingPropDrawDimension } from "./GroomingPropDrawDimension";

/** Units used consistently in applicable bands and complete model records. */
export const GROOMING_PROP_DRAW_UNITS: Readonly<
  Record<GroomingPropDrawDimension, AutoMovieModelUnit>
> = {
  length: "m",
  width: "m",
  thickness: "m",
  mass: "kg",
};
