import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeNecklace } from "../../models/props/equipment/AutoMovieArchetypeNecklace";

/** Each dimension's unit. */
export const NECKLACE_UNITS: Readonly<
  Record<AutoMovieArchetypeNecklace.Dimension, AutoMovieModelUnit>
> = {
  length: "m",
  breadth: "m",
  disc: "m",
  mass: "kg",
  thread: "m",
  hold: "degrees",
  claspLength: "m",
  discThickness: "m",
  semiBreadth: "m",
  semiDepth: "m",
};
