import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeFloorHazardPatch } from "../../models/architecture/structure/AutoMovieArchetypeFloorHazardPatch";

/** Metres for every length of a patch and its sign, kilograms for masses. */
export const FLOOR_HAZARD_UNITS: Readonly<
  Record<AutoMovieArchetypeFloorHazardPatch.Dimension, AutoMovieModelUnit>
> = {
  thickness: "m",
  mass: "kg",
  signWidth: "m",
  signHeight: "m",
  signSpread: "m",
  signPanel: "m",
  signX: "m",
  signZ: "m",
  signMass: "kg",
};
