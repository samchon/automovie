import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeRoundabout } from "../../models/architecture/structure/AutoMovieArchetypeRoundabout";

/** Units recorded in the model's draw provenance. */
export const ROUNDABOUT_UNITS: Readonly<
  Record<AutoMovieArchetypeRoundabout.Dimension, AutoMovieModelUnit>
> = {
  radius: "m",
  height: "m",
  deck: "m",
  spindleRadius: "m",
  inboard: "m",
  barHeight: "m",
  barDiameter: "m",
  gripLength: "m",
  barReach: "m",
  mass: "kg",
  discMass: "kg",
};
