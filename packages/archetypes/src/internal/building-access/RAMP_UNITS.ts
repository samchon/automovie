import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeRamp } from "../../models/architecture/structure/AutoMovieArchetypeRamp";

/**
 * A ratio for `slope`, metres for `rise` and `width`, and kilograms for
 * `mass`.
 */
export const RAMP_UNITS: Readonly<
  Record<AutoMovieArchetypeRamp.Dimension, AutoMovieModelUnit>
> = {
  slope: "",
  rise: "m",
  width: "m",
  mass: "kg",
};
