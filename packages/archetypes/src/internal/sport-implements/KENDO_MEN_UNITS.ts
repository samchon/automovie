import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeKendoMen } from "../../models/sport/equipment/AutoMovieArchetypeKendoMen";

/** The unit of each of its dimensions. */
export const KENDO_MEN_UNITS: Readonly<Record<AutoMovieArchetypeKendoMen.Dimension, AutoMovieModelUnit>> = {
  width: "m",
  height: "m",
  depth: "m",
  padThickness: "m",
  crownHeight: "m",
  grilleHeight: "m",
  grilleBulge: "m",
  barDiameter: "m",
  throatWidth: "m",
  throatSwing: "degrees",
  shoulderLength: "m",
  shoulderDepth: "m",
  shoulderSpread: "degrees",
  shoulderSwing: "degrees",
  mass: "kg",
};
