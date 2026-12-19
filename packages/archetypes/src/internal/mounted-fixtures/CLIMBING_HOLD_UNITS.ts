import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeClimbingHold } from "../../models/architecture/structure/AutoMovieArchetypeClimbingHold";

/** Units recorded in the model's draw provenance. */
export const CLIMBING_HOLD_UNITS: Readonly<
  Record<AutoMovieArchetypeClimbingHold.Dimension, AutoMovieModelUnit>
> = {
  width: "m",
  rise: "m",
  depth: "m",
  mass: "kg",
};
