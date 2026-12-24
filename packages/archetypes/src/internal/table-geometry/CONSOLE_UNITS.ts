import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeConsole } from "../../models/furniture/AutoMovieArchetypeConsole";

/** Metres for every size, kilograms for the mass. */
export const CONSOLE_UNITS: Readonly<
  Record<AutoMovieArchetypeConsole.Dimension, AutoMovieModelUnit>
> = {
  width: "m",
  height: "m",
  depth: "m",
  reach: "m",
  slab: "m",
  panel: "m",
  sheet: "m",
  mass: "kg",
};
