import type { AutoMovieModelUnit } from "@automovie/interface";

import type { HandToolDrawDimension } from "./HandToolDrawDimension";

/** Units shared by the hand-tool bands and whole table-knife model records. */
export const HAND_TOOL_DRAW_UNITS: Readonly<
  Record<HandToolDrawDimension, AutoMovieModelUnit>
> = {
  length: "m",
  gripDiameter: "m",
  blade: "m",
  bladeWidth: "m",
  bowl: "m",
  headMass: "kg",
  mass: "kg",
};
