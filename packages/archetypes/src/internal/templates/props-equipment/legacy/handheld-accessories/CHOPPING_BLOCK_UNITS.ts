import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeChoppingBlock } from "../../../../../templates/props/AutoMovieArchetypeChoppingBlock";

/** Units of each dimension. */
export const CHOPPING_BLOCK_UNITS: Readonly<
  Record<AutoMovieArchetypeChoppingBlock.Dimension, AutoMovieModelUnit>
> = {
  radius: "m",
  height: "m",
  mass: "kg",
};
