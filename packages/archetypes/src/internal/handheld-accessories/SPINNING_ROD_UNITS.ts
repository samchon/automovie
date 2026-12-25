import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeSpinningRod } from "../../models/props/tool/AutoMovieArchetypeSpinningRod";

/** Each dimension's unit. */
export const SPINNING_ROD_UNITS: Readonly<
  Record<AutoMovieArchetypeSpinningRod.Dimension, AutoMovieModelUnit>
> = {
  length: "m",
  gripDiameter: "m",
  maximumLength: "m",
  mass: "kg",
  retrieve: "m",
  crank: "m",
  gripLength: "m",
  blankDiameter: "m",
  tipDiameter: "m",
  reelDrop: "m",
  spool: "m",
  spoolLength: "m",
  handleReach: "m",
  knobDiameter: "m",
  knobLength: "m",
  guide: "m",
  guideWire: "m",
  line: "m",
  reelWidth: "m",
  reelHeight: "m",
  reelDepth: "m",
  reelRise: "m",
  reelRod: "m",
  rotorWire: "m",
  reelTop: "m",
  crankRoom: "m",
};
