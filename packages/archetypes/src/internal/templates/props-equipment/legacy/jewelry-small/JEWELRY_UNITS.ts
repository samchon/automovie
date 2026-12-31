import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeJewelrySmall } from "../../../../../templates/props/AutoMovieArchetypeJewelrySmall";

/** Units of every small jewelry measurement. */
export const JEWELRY_UNITS: Readonly<
  Record<AutoMovieArchetypeJewelrySmall.Dimension, AutoMovieModelUnit>
> = {
  hoopDiameter: "m",
  dropLength: "m",
  stoneDiameter: "m",
  wire: "m",
  diameter: "m",
  length: "m",
  ornamentDiameter: "m",
  prongSpacing: "m",
  swing: "degrees",
  mass: "kg",
};
