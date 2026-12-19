import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeThrowingCircle } from "../../models/sport/field/AutoMovieArchetypeThrowingCircle";

/** Each throwing circle dimension's unit. */
export const THROWING_CIRCLE_UNITS: Readonly<
  Record<AutoMovieArchetypeThrowingCircle.Dimension, AutoMovieModelUnit>
> = {
  diameter: "m",
  width: "m",
  radius: "m",
  mass: "kg",
};
