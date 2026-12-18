import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeTrampoline } from "../../gym/AutoMovieArchetypeTrampoline";

/** Each trampoline dimension's unit. */
export const TRAMPOLINE_UNITS: Readonly<
  Record<AutoMovieArchetypeTrampoline.Dimension, AutoMovieModelUnit>
> = {
  height: "m",
  width: "m",
  length: "m",
  mass: "kg",
};
