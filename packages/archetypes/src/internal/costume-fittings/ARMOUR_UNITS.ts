import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeArmour } from "../../models/weapons/AutoMovieArchetypeArmour";

/** Uses metres for lengths and kilograms for mass in bands and records. */
export const ARMOUR_UNITS: Readonly<
  Record<AutoMovieArchetypeArmour.Dimension, AutoMovieModelUnit>
> = {
  height: "m",
  width: "m",
  depth: "m",
  thickness: "m",
  pad: "m",
  mass: "kg",
};
