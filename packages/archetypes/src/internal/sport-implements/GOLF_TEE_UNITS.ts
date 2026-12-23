import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeGolfTee } from "../../models/sport/equipment/AutoMovieArchetypeGolfTee";

/** Each golf tee dimension's unit. */
export const GOLF_TEE_UNITS: Readonly<
  Record<AutoMovieArchetypeGolfTee.Dimension, AutoMovieModelUnit>
> = {
  height: "m",
  buried: "m",
  stem: "m",
  head: "m",
  seat: "m",
  lip: "m",
  lipWidth: "m",
  flare: "m",
  point: "m",
  mass: "kg",
};
