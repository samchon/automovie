import type { AutoMovieArchetypeVacuumCleaner } from "../../../templates/props/household/AutoMovieArchetypeVacuumCleaner";
import type { AutoMovieModelUnit } from "@automovie/interface";

export const VACUUM_CLEANER_UNITS: Readonly<Record<AutoMovieArchetypeVacuumCleaner.Dimension, AutoMovieModelUnit>> = {
  headWidth: "m",
  headDepth: "m",
  headHeight: "m",
  wheelDiameter: "m",
  wheelWidth: "m",
  wandLength: "m",
  wandDiameter: "m",
  canisterDiameter: "m",
  canisterHeight: "m",
  handleReach: "m",
  handleDiameter: "m",
  triggerTravel: "m",
  mass: "kg",
};
