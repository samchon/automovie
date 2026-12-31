import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeUnevenBars } from "../../../../templates/gym/AutoMovieArchetypeUnevenBars";

/** Metres for the uneven bars' geometry and kilograms for the model's mass. */
export const UNEVEN_BARS_UNITS: Readonly<
  Record<AutoMovieArchetypeUnevenBars.Dimension, AutoMovieModelUnit>
> = {
  length: "m",
  diameter: "m",
  lowHeight: "m",
  highHeight: "m",
  diagonal: "m",
  mass: "kg",
  between: "m",
  post: "m",
  foot: "m",
  footWidth: "m",
  overhang: "m",
  guySpan: "m",
  guyDepth: "m",
  guyDiameter: "m",
  sag: "m",
};
