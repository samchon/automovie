import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeAccessoryWearable } from "../../models/props/equipment/AutoMovieArchetypeAccessoryWearable";

/** Units of every sock and belt measurement. */
export const ACCESSORY_UNITS: Readonly<
  Record<AutoMovieArchetypeAccessoryWearable.Dimension, AutoMovieModelUnit>
> = {
  footLength: "m",
  legLength: "m",
  ankleDiameter: "m",
  length: "m",
  width: "m",
  buckleWidth: "m",
  thickness: "m",
  mass: "kg",
};
