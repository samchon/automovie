import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeRoundabout } from "../../models/architecture/structure/AutoMovieArchetypeRoundabout";

/** Units of the roundabout's turning disc. */
export const ROUNDABOUT_DISC_UNITS: Readonly<
  Record<AutoMovieArchetypeRoundabout.DiscDimension, AutoMovieModelUnit>
> = {
  radius: "m",
  height: "m",
  deck: "m",
  inboard: "m",
  barHeight: "m",
  barDiameter: "m",
  gripLength: "m",
  mass: "kg",
  barReach: "m",
  barSpacing: "m",
};
