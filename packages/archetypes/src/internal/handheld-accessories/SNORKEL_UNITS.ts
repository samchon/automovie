import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeSnorkel } from "../../models/props/equipment/AutoMovieArchetypeSnorkel";

/** Units for the tube's vertical rise and mass. */
export const SNORKEL_UNITS: Readonly<
  Record<AutoMovieArchetypeSnorkel.Dimension, AutoMovieModelUnit>
> = {
  length: "m",
  mass: "kg",
};
