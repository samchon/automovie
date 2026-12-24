import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeRoundabout } from "../../models/architecture/structure/AutoMovieArchetypeRoundabout";

/** Units of the roundabout's fixed base. */
export const ROUNDABOUT_UNITS: Readonly<
  Record<AutoMovieArchetypeRoundabout.Dimension, AutoMovieModelUnit>
> = {
  radius: "m",
  height: "m",
  deck: "m",
  spindleRadius: "m",
  mass: "kg",
};
