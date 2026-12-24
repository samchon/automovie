import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeLoadingTower } from "../../models/architecture/structure/AutoMovieArchetypeLoadingTower";

/** Model lengths are metres and mass is kilograms. */
export const LOADING_TOWER_UNITS: Readonly<
  Record<AutoMovieArchetypeLoadingTower.Dimension, AutoMovieModelUnit>
> = {
  width: "m",
  depth: "m",
  platformHeight: "m",
  gangwayDepth: "m",
  boardingHeight: "m",
  boardingDepth: "m",
  thickness: "m",
  doorWidth: "m",
  doorHeight: "m",
  parapetHeight: "m",
  wheelRadius: "m",
  wheelWidth: "m",
  wheelbase: "m",
  hubRadius: "m",
  hubReach: "m",
  mass: "kg",
};
