import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeShrub } from "../../models/nature/AutoMovieArchetypeShrub";

/** The unit of each shrub dimension. */
export const SHRUB_UNITS: Readonly<
  Record<AutoMovieArchetypeShrub.Dimension, AutoMovieModelUnit>
> = {
  height: "m",
  width: "m",
  stemRise: "m",
  stemRun: "m",
  stemLength: "m",
  mass: "kg",
};
