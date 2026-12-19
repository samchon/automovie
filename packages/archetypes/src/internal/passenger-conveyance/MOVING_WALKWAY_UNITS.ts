import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeMovingWalkway } from "../../models/architecture/building/AutoMovieArchetypeMovingWalkway";

/** Units recorded in the model's draw provenance. */
export const MOVING_WALKWAY_UNITS: Readonly<
  Record<AutoMovieArchetypeMovingWalkway.Dimension, AutoMovieModelUnit>
> = {
  length: "m",
  width: "m",
  handrail: "m",
  mass: "kg",
};
