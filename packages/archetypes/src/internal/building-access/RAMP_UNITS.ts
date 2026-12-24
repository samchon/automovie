import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeRamp } from "../../models/architecture/structure/AutoMovieArchetypeRamp";

/**
 * A ratio for `slope`, metres for `run`, `length`, `rise`, `width` and the
 * rail, and kilograms for `mass`.
 */
export const RAMP_UNITS: Readonly<
  Record<AutoMovieArchetypeRamp.Dimension, AutoMovieModelUnit>
> = {
  run: "m",
  length: "m",
  slope: "",
  rise: "m",
  width: "m",
  railHeight: "m",
  railDiameter: "m",
  mass: "kg",
};
