import type { AutoMovieArchetypeLoadingTower } from "../../architecture/structure/AutoMovieArchetypeLoadingTower";
import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";

/** Model lengths are metres and mass is kilograms. */
export const LOADING_TOWER_UNITS: Readonly<Record<AutoMovieArchetypeLoadingTower.Dimension, AutoMovieArchetypeDrawSession.Unit>> = {
  width: "m",
  depth: "m",
  platformHeight: "m",
  gangwayDepth: "m",
  mass: "kg",
};
