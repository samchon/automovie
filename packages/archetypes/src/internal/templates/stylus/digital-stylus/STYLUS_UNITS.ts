import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeStylus } from "../../../../templates/props/AutoMovieArchetypeStylus";

/** Units of the stylus measurements. */
export const STYLUS_UNITS: Readonly<
  Record<AutoMovieArchetypeStylus.Dimension, AutoMovieModelUnit>
> = {
  length: "m",
  diameter: "m",
  mass: "kg",
  buttonTravel: "m",
  noseLength: "m",
  eraserLength: "m",
  buttonLength: "m",
  buttonWidth: "m",
  buttonRise: "m",
  buttonSetback: "m",
};
