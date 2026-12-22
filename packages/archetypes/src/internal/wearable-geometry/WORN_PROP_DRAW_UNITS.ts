import type { AutoMovieModelUnit } from "@automovie/interface";

import type { WornPropDrawDimension } from "./WornPropDrawDimension";

/** Shared physical units for the four wearable dimension records. */
export const WORN_PROP_DRAW_UNITS: Readonly<
  Record<WornPropDrawDimension, AutoMovieModelUnit>
> = {
  width: "m",
  depth: "m",
  height: "m",
  mass: "kg",
  holdShare: "",
  strapWidth: "m",
  caseLength: "m",
  thickness: "m",
  bridge: "m",
  lensHeight: "m",
  visorLength: "m",
  cuffHeight: "m",
  wristDiameter: "m",
  crownDiameter: "m",
};
