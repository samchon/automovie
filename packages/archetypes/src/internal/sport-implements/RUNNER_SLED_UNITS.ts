import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeRunnerSled } from "../../models/sport/equipment/AutoMovieArchetypeRunnerSled";

/** Each runner sled dimension's unit, which any model's figure for it shares. */
export const RUNNER_SLED_UNITS: Readonly<
  Record<AutoMovieArchetypeRunnerSled.Dimension, AutoMovieModelUnit>
> = {
  length: "m",
  width: "m",
  height: "m",
  barDepth: "m",
  deckThickness: "m",
  inset: "m",
  kneeLength: "m",
  nose: "m",
  runnerWidth: "m",
  runnerHeight: "m",
  seat: "m",
  kneeInset: "m",
  steer: "degrees",
  mass: "kg",
};
