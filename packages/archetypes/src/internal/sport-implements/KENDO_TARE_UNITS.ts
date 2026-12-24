import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeKendoTare } from "../../models/sport/equipment/AutoMovieArchetypeKendoTare";

/** The unit of each of its dimensions. */
export const KENDO_TARE_UNITS: Readonly<Record<AutoMovieArchetypeKendoTare.Dimension, AutoMovieModelUnit>> = {
  width: "m",
  height: "m",
  depth: "m",
  padThickness: "m",
  beltHeight: "m",
  beltTurn: "degrees",
  beltBend: "degrees",
  flapWidth: "m",
  flapSwing: "degrees",
  rearFlapWidth: "m",
  rearFlapHeight: "m",
  mass: "kg",
};
