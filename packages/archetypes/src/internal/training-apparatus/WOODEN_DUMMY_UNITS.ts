import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeWoodenDummy } from "../../models/gym/AutoMovieArchetypeWoodenDummy";

/** Each wooden dummy dimension's unit. */
export const WOODEN_DUMMY_UNITS: Readonly<
  Record<AutoMovieArchetypeWoodenDummy.Dimension, AutoMovieModelUnit>
> = {
  height: "m",
  diameter: "m",
  arm: "m",
  leg: "m",
  shoulder: "m",
  mass: "kg",
};
