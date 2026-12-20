import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeRamp } from "../../models/architecture/structure/AutoMovieArchetypeRamp";

/**
 * A ratio for `slope`, metres for `run`, `length`, `rise` and `width`, and
 * kilograms for `mass`.
 */
export const RAMP_UNITS: Readonly<
  Record<AutoMovieArchetypeRamp.Dimension, AutoMovieModelUnit>
> = {
  run: "m",
  length: "m",
  slope: "",
  rise: "m",
  width: "m",
  mass: "kg",
};
