import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeHammerThrow } from "../../models/sport/equipment/AutoMovieArchetypeHammerThrow";

/** Each hammer dimension's unit. */
export const HAMMER_THROW_UNITS: Readonly<
  Record<AutoMovieArchetypeHammerThrow.Dimension, AutoMovieModelUnit>
> = {
  length: "m",
  diameter: "m",
  mass: "kg",
};
