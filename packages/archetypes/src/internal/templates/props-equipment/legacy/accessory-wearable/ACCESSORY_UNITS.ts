import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeAccessoryWearable } from "../../../../../templates/props/AutoMovieArchetypeAccessoryWearable";

/** Units of every belt measurement. */
export const ACCESSORY_UNITS: Readonly<
  Record<AutoMovieArchetypeAccessoryWearable.Dimension, AutoMovieModelUnit>
> = {
  length: "m",
  breadth: "m",
  depth: "m",
  waistRound: "m",
  width: "m",
  buckleWidth: "m",
  thickness: "m",
  pinTravel: "degrees",
  mass: "kg",
};
