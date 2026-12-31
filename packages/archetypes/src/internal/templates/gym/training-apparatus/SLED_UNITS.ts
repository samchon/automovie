import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeSled } from "../../../../templates/gym/AutoMovieArchetypeSled";

/** Each push sled dimension's unit. */
export const SLED_UNITS: Readonly<
  Record<AutoMovieArchetypeSled.Dimension, AutoMovieModelUnit>
> = {
  height: "m",
  spacing: "m",
  length: "m",
  width: "m",
  base: "m",
  pole: "m",
  poleInset: "m",
  hand: "m",
  poleMass: "kg",
  mass: "kg",
};
