import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeBarrel } from "../../../../templates/furniture/AutoMovieArchetypeBarrel";

/** Metres for diameter and height, kilograms for the empty mass and the contents. */
export const BARREL_UNITS: Readonly<
  Record<AutoMovieArchetypeBarrel.Dimension, AutoMovieModelUnit>
> = {
  diameter: "m",
  height: "m",
  mass: "kg",
  load: "kg",
};
