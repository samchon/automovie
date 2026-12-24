import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeStageCasing } from "../../models/weapons/AutoMovieArchetypeStageCasing";

/** Each casing dimension's unit. */
export const STAGE_CASING_UNITS: Readonly<
  Record<AutoMovieArchetypeStageCasing.Dimension, AutoMovieModelUnit>
> = {
  length: "m",
  diameter: "m",
  base: "m",
  shoulder: "m",
  neck: "m",
  neckLength: "m",
  shoulderLength: "m",
  lip: "m",
  groove: "m",
  grooveLength: "m",
  head: "m",
  wall: "m",
  mass: "kg",
};
