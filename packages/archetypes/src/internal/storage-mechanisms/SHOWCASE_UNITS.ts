import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeShowcase } from "../../models/furniture/AutoMovieArchetypeShowcase";

/** Metres for every extent and kilograms for the empty case. */
export const SHOWCASE_UNITS: Readonly<
  Record<AutoMovieArchetypeShowcase.Dimension, AutoMovieModelUnit>
> = {
  length: "m",
  height: "m",
  depth: "m",
  base: "m",
  post: "m",
  glass: "m",
  shelfDepth: "m",
  overlap: "m",
  trackGap: "m",
  slotWidth: "m",
  slotHeight: "m",
  slotInset: "m",
  mass: "kg",
};
