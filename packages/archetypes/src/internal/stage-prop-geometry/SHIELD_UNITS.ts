import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeShield } from "../../models/weapons/AutoMovieArchetypeShield";

/** Each shield dimension's unit. */
export const SHIELD_UNITS: Readonly<
  Record<AutoMovieArchetypeShield.Dimension, AutoMovieModelUnit>
> = {
  diameter: "m",
  mass: "kg",
  boardThickness: "m",
  binding: "m",
  bossRadius: "m",
  bossHeight: "m",
  bossWall: "m",
  holeRadius: "m",
  gripDiameter: "m",
  gripLength: "m",
  gripOffset: "m",
  gripRoom: "m",
  strapOffset: "m",
  strapSpan: "m",
  strapWidth: "m",
  strapThickness: "m",
  armRoom: "m",
};
