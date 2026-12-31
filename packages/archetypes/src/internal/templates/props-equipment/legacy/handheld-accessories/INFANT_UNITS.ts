import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeInfant } from "../../../../../templates/props/AutoMovieArchetypeInfant";

/** Units of each dimension. */
export const INFANT_UNITS: Readonly<
  Record<AutoMovieArchetypeInfant.Dimension, AutoMovieModelUnit>
> = {
  length: "m",
  head: "m",
  width: "m",
  depth: "m",
  headMass: "kg",
  mass: "kg",
  back: "",
  neck: "degrees",
};
