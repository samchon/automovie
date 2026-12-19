import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeVaultingPole } from "../../models/sport/equipment/AutoMovieArchetypeVaultingPole";

/** Each vaulting pole dimension's unit, which its band and any model's figure share. */
export const VAULTING_POLE_UNITS: Readonly<
  Record<AutoMovieArchetypeVaultingPole.Dimension, AutoMovieModelUnit>
> = {
  length: "m",
  diameter: "m",
  hold: "m",
  spacing: "m",
  mass: "kg",
  rating: "kg",
};
