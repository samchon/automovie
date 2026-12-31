import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeTrampoline } from "../../../../templates/gym/AutoMovieArchetypeTrampoline";

/** Each trampoline dimension's unit. */
export const TRAMPOLINE_UNITS: Readonly<
  Record<AutoMovieArchetypeTrampoline.Dimension, AutoMovieModelUnit>
> = {
  height: "m",
  width: "m",
  length: "m",
  bedThickness: "m",
  railRadius: "m",
  margin: "m",
  dip: "m",
  mass: "kg",
};
