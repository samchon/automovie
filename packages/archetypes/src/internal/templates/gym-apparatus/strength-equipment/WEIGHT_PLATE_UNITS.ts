import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeWeightPlate } from "../../../../templates/gym/AutoMovieArchetypeWeightPlate";

/** The unit of each dimension of a loose weight plate. */
export const WEIGHT_PLATE_UNITS: Readonly<
  Record<AutoMovieArchetypeWeightPlate.Dimension, AutoMovieModelUnit>
> = {
  diameter: "m",
  thickness: "m",
  bore: "m",
  mass: "kg",
  openingInner: "m",
  openingOuter: "m",
  openingSpan: "degrees",
  openingRise: "degrees",
};
