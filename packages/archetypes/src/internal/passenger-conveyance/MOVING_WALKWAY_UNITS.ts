import type { AutoMovieArchetypeMovingWalkway } from "../../architecture/building/AutoMovieArchetypeMovingWalkway";
import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";

/** Units recorded in the model's draw provenance. */
export const MOVING_WALKWAY_UNITS: Readonly<
  Record<
    AutoMovieArchetypeMovingWalkway.Dimension,
    AutoMovieArchetypeDrawSession.Unit
  >
> = {
  length: "m",
  width: "m",
  handrail: "m",
  mass: "kg",
};
