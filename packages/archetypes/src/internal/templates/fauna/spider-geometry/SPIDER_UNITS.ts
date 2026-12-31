import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeSpider } from "../../../../templates/animals/AutoMovieArchetypeSpider";

/** Units of the measurements. */
export const SPIDER_UNITS: Readonly<
  Record<AutoMovieArchetypeSpider.Dimension, AutoMovieModelUnit>
> = {
  length: "m",
  mass: "kg",
};
