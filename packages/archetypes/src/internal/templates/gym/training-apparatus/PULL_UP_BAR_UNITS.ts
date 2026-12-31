import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypePullUpBar } from "../../../../templates/gym/AutoMovieArchetypePullUpBar";

/** Each pull-up bar dimension's unit. */
export const PULL_UP_BAR_UNITS: Readonly<
  Record<AutoMovieArchetypePullUpBar.Dimension, AutoMovieModelUnit>
> = {
  upright: "m",
  height: "m",
  length: "m",
  diameter: "m",
  mass: "kg",
  top: "m",
  plate: "m",
  plateThickness: "m",
  guySpan: "m",
  guyDepth: "m",
  guyDiameter: "m",
  sag: "m",
};
