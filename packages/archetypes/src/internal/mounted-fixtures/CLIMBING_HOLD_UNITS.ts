import type { AutoMovieArchetypeClimbingHold } from "../../architecture/structure/AutoMovieArchetypeClimbingHold";
import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";

/** Units recorded in the model's draw provenance. */
export const CLIMBING_HOLD_UNITS: Readonly<Record<AutoMovieArchetypeClimbingHold.Dimension, AutoMovieArchetypeDrawSession.Unit>> = {
  width: "m",
  rise: "m",
  depth: "m",
  mass: "kg",
};
