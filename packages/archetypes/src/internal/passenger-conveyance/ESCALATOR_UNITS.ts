import type { AutoMovieArchetypeEscalator } from "../../architecture/building/AutoMovieArchetypeEscalator";
import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";

/** Units recorded in the model's draw provenance. */
export const ESCALATOR_UNITS: Readonly<
  Record<AutoMovieArchetypeEscalator.Dimension, AutoMovieArchetypeDrawSession.Unit>
> = {
  rise: "m",
  width: "m",
  handrail: "m",
  mass: "kg",
  incline: "degrees",
  speed: "m/s",
  level: "",
  upperRadius: "m",
  lowerRadius: "m",
};
