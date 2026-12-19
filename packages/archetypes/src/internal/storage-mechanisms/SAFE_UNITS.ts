import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeSafe } from "../../models/furniture/AutoMovieArchetypeSafe";

/** Metres for body and door geometry, kilograms for body mass. */
export const SAFE_UNITS: Readonly<
  Record<AutoMovieArchetypeSafe.Dimension, AutoMovieModelUnit>
> = {
  height: "m",
  width: "m",
  depth: "m",
  clearHeight: "m",
  clearWidth: "m",
  door: "m",
  mass: "kg",
};
