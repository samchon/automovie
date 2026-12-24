import type { AutoMovieModelUnit } from "@automovie/interface";

import type { HandToolDrawDimension } from "./HandToolDrawDimension";

/** Units shared by the hand-tool bands and whole table-knife model records. */
export const HAND_TOOL_DRAW_UNITS: Readonly<
  Record<HandToolDrawDimension, AutoMovieModelUnit>
> = {
  length: "m",
  gripDiameter: "m",
  gripLength: "m",
  blade: "m",
  bladeWidth: "m",
  bladeThickness: "m",
  sheet: "m",
  tineLength: "m",
  bowl: "m",
  bowlWidth: "m",
  bowlDepth: "m",
  hook: "m",
  headHeight: "m",
  headWidth: "m",
  headSpan: "m",
  peenLength: "m",
  neckDiameter: "m",
  clawGap: "m",
  clawThickness: "m",
  clawDrop: "m",
  shankDiameter: "m",
  tipLength: "m",
  tipThickness: "m",
  tipWidth: "m",
  tipEdge: "m",
  toothDepth: "m",
  cheekDiameter: "m",
  cheekSpacing: "m",
  wire: "m",
  ring: "m",
  pointLength: "m",
  headMass: "kg",
  mass: "kg",
};
