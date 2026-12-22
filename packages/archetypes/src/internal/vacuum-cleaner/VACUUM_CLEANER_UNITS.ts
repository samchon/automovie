import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeVacuumCleaner } from "../../models/props/household/AutoMovieArchetypeVacuumCleaner";

/** The unit of every vacuum cleaner measurement. */
export const VACUUM_CLEANER_UNITS: Readonly<
  Record<AutoMovieArchetypeVacuumCleaner.Dimension, AutoMovieModelUnit>
> = {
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
