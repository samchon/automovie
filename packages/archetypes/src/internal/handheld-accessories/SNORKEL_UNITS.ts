import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeSnorkel } from "../../models/props/equipment/AutoMovieArchetypeSnorkel";

/** Units for the tube's rise, its widths, the mouthpiece's reach and the mass. */
export const SNORKEL_UNITS: Readonly<
  Record<AutoMovieArchetypeSnorkel.Dimension, AutoMovieModelUnit>
> = {
  length: "m",
  diameter: "m",
  bore: "m",
  reach: "m",
  mass: "kg",
};
