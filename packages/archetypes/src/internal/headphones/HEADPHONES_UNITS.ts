import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeHeadphones } from "../../models/props/instrument/AutoMovieArchetypeHeadphones";

/** Units of every headphone measurement. */
export const HEADPHONES_UNITS: Readonly<
  Record<AutoMovieArchetypeHeadphones.Dimension, AutoMovieModelUnit>
> = {
  width: "m",
  cupDiameter: "m",
  cupDepth: "m",
  bandHeight: "m",
  bandThickness: "m",
  stretch: "m",
  padThickness: "m",
  crownPad: "m",
  swivel: "degrees",
  mass: "kg",
};
