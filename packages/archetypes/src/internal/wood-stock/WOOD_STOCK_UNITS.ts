import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeWoodStock } from "../../models/props/tool/AutoMovieArchetypeWoodStock";

/** Units of the board's and the sawhorse's measurements. */
export const WOOD_STOCK_UNITS: Readonly<
  Record<AutoMovieArchetypeWoodStock.Dimension, AutoMovieModelUnit>
> = {
  length: "m",
  width: "m",
  thickness: "m",
  cut: "m",
  hold: "m",
  height: "m",
  beamDepth: "m",
  spread: "m",
  legDiameter: "m",
  legSpan: "m",
  rungRise: "m",
  rungDiameter: "m",
  mass: "kg",
};
