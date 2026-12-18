import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeGolfClub } from "../../models/sport/equipment/AutoMovieArchetypeGolfClub";

/** Each dimension's unit, which its band and any model's figure for it share. */
export const GOLF_CLUB_UNITS: Readonly<
  Record<AutoMovieArchetypeGolfClub.Dimension, AutoMovieModelUnit>
> = {
  length: "m",
  headWidth: "m",
  headDepth: "m",
  gripDiameter: "m",
  mass: "kg",
};
