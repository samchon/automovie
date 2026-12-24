import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeDragged } from "../../models/vehicles/land/AutoMovieArchetypeDragged";

/** Each dimension's unit. */
export const DRAGGED_UNITS: Readonly<
  Record<AutoMovieArchetypeDragged.Dimension, AutoMovieModelUnit>
> = {
  length: "m",
  width: "m",
  height: "m",
  bedLength: "m",
  handleHeight: "m",
  handleSpread: "m",
  shareLength: "m",
  shareDepth: "m",
  mouldboardLength: "m",
  mouldboardHeight: "m",
  beamRise: "m",
  beamDiameter: "m",
  handleDiameter: "m",
  standardWidth: "m",
  mouldboardSheet: "m",
  mouldboardBehind: "m",
  gripLength: "m",
  barWidth: "m",
  barHeight: "m",
  tineDiameter: "m",
  runnerWidth: "m",
  runnerHeight: "m",
  bedThickness: "m",
  mass: "kg",
};
