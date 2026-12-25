import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeKendoDo } from "../../models/sport/equipment/AutoMovieArchetypeKendoDo";

/** The unit of each of its dimensions. */
export const KENDO_DO_UNITS: Readonly<Record<AutoMovieArchetypeKendoDo.Dimension, AutoMovieModelUnit>> = {
  width: "m",
  height: "m",
  depth: "m",
  padThickness: "m",
  plateHeight: "m",
  wrap: "m",
  chestArc: "degrees",
  mass: "kg",
};
