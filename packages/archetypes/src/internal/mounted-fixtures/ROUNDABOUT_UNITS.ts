import type { AutoMovieArchetypeRoundabout } from "../../architecture/structure/AutoMovieArchetypeRoundabout";
import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";

/** Units recorded in the model's draw provenance. */
export const ROUNDABOUT_UNITS: Readonly<Record<AutoMovieArchetypeRoundabout.Dimension, AutoMovieArchetypeDrawSession.Unit>> = {
  radius: "m",
  height: "m",
  mass: "kg",
};
