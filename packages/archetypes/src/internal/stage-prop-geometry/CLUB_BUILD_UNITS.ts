import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeClub } from "../../models/weapons/AutoMovieArchetypeClub";

/**
 * The retained dimension units.
 */
export const CLUB_BUILD_UNITS: Readonly<
  Record<AutoMovieArchetypeClub.Dimension, AutoMovieModelUnit>
> = {
  length: "m",
  diameter: "m",
  handleDiameter: "m",
  mass: "kg",
};
