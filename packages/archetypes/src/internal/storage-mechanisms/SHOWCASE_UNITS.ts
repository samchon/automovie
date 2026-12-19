import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeShowcase } from "../../models/furniture/AutoMovieArchetypeShowcase";

/** Metres for catalogue length and kilograms for catalogue mass. */
export const SHOWCASE_UNITS: Readonly<
  Record<AutoMovieArchetypeShowcase.Dimension, AutoMovieModelUnit>
> = {
  length: "m",
  mass: "kg",
};
