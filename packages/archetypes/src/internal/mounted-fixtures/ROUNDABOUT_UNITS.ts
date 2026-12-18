import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeRoundabout } from "../../models/architecture/structure/AutoMovieArchetypeRoundabout";

/** Units recorded in the model's draw provenance. */
export const ROUNDABOUT_UNITS: Readonly<
  Record<AutoMovieArchetypeRoundabout.Dimension, AutoMovieModelUnit>
> = {
  radius: "m",
  height: "m",
  mass: "kg",
};
