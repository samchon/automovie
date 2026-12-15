import type { AutoMovieArchetypeSwing } from "../../architecture/structure/AutoMovieArchetypeSwing";
import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";

/** Units recorded in the model's draw provenance. */
export const SWING_UNITS: Readonly<Record<AutoMovieArchetypeSwing.Dimension, AutoMovieArchetypeDrawSession.Unit>> = {
  pivot: "m",
  clearance: "m",
  seatWidth: "m",
  seatDepth: "m",
  grip: "m",
  mass: "kg",
};
