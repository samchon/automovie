import type { AutoMovieModelUnit } from "@automovie/interface";

import type { BarSleeveDimension } from "./BarSleeveDimension";

/** The unit of each dimension of a bar's sleeves. */
export const BAR_SLEEVE_UNITS: Readonly<Record<BarSleeveDimension, AutoMovieModelUnit>> = {
  between: "m",
  collar: "m",
  loadable: "m",
  sleeve: "m",
  load: "kg",
  stack: "m",
  disc: "m",
  length: "m",
};
