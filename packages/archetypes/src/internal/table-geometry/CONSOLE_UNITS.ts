import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeConsole } from "../../models/furniture/AutoMovieArchetypeConsole";

/** Metres for width and height, kilograms for the model mass. */
export const CONSOLE_UNITS: Readonly<
  Record<AutoMovieArchetypeConsole.Dimension, AutoMovieModelUnit>
> = {
  width: "m",
  height: "m",
  mass: "kg",
};
