import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeBed } from "../../models/furniture/AutoMovieArchetypeBed";

/** Metres for bed geometry and kilograms for empty model mass. */
export const BED_UNITS: Readonly<
  Record<AutoMovieArchetypeBed.Dimension, AutoMovieModelUnit>
> = {
  width: "m",
  length: "m",
  height: "m",
  thickness: "m",
  overallLength: "m",
  overallWidth: "m",
  litter: "m",
  rail: "m",
  gap: "m",
  clearance: "m",
  footHeight: "m",
  mass: "kg",
};
