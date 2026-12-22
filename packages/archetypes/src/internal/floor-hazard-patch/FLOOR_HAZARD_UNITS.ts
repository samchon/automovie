import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeFloorHazardPatch } from "../../models/architecture/structure/AutoMovieArchetypeFloorHazardPatch";

/** Metres for every length of water or sign, kilograms for the mass. */
export const FLOOR_HAZARD_UNITS: Readonly<
  Record<AutoMovieArchetypeFloorHazardPatch.Dimension, AutoMovieModelUnit>
> = {
  thickness: "m",
  width: "m",
  height: "m",
  spread: "m",
  panel: "m",
  mass: "kg",
};
