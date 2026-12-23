import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeDiscus } from "../../models/sport/equipment/AutoMovieArchetypeDiscus";

/** Each discus dimension's unit. */
export const DISCUS_UNITS: Readonly<
  Record<AutoMovieArchetypeDiscus.Dimension, AutoMovieModelUnit>
> = {
  diameter: "m",
  thickness: "m",
  flat: "m",
  rim: "m",
  hook: "m",
  rimDensity: "",
  mass: "kg",
};
