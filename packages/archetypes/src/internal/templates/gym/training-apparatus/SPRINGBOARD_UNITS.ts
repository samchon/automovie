import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeSpringboard } from "../../../../templates/gym/AutoMovieArchetypeSpringboard";

/** Each springboard dimension's unit. */
export const SPRINGBOARD_UNITS: Readonly<
  Record<AutoMovieArchetypeSpringboard.Dimension, AutoMovieModelUnit>
> = {
  length: "m",
  width: "m",
  height: "m",
  mass: "kg",
  front: "m",
  crest: "m",
  arch: "m",
  deck: "m",
  base: "m",
  baseLength: "m",
  spring: "m",
};
