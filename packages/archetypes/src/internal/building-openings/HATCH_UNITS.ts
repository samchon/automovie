import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeHatch } from "../../models/architecture/building/AutoMovieArchetypeHatch";

/** Kilograms for the hatch's mass. */
export const HATCH_UNITS: Readonly<
  Record<AutoMovieArchetypeHatch.Dimension, AutoMovieModelUnit>
> = {
  mass: "kg",
};
