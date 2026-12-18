import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeStartingBlock } from "../../models/sport/field/AutoMovieArchetypeStartingBlock";

/** Each starting block dimension's unit, which its band and any model's figure for it share. */
export const STARTING_BLOCK_UNITS: Readonly<
  Record<AutoMovieArchetypeStartingBlock.Dimension, AutoMovieModelUnit>
> = {
  setback: "m",
  spacing: "m",
  angle: "degrees",
  rail: "m",
  plateWidth: "m",
  plateHeight: "m",
  mass: "kg",
};
