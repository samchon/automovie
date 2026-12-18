import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeKendoArmour } from "../../models/sport/equipment/AutoMovieArchetypeKendoArmour";

/** Each kendo armour dimension's unit, which its band shares. */
export const KENDO_ARMOUR_UNITS: Readonly<
  Record<AutoMovieArchetypeKendoArmour.Dimension, AutoMovieModelUnit>
> = {
  width: "m",
  height: "m",
  depth: "m",
  mass: "kg",
};
