import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeStreetFixture } from "../../models/architecture/structure/AutoMovieArchetypeStreetFixture";

/** Metres for every length and kilograms for `mass`. */
export const STREET_FIXTURE_UNITS: Readonly<
  Record<AutoMovieArchetypeStreetFixture.Dimension, AutoMovieModelUnit>
> = {
  height: "m",
  diameter: "m",
  nozzleHeight: "m",
  pumperReach: "m",
  hoseReach: "m",
  base: "m",
  foot: "m",
  tip: "m",
  baseHeight: "m",
  head: "m",
  headHeight: "m",
  blankThickness: "m",
  mass: "kg",
};
