import type { AutoMovieArchetypeSeesaw } from "../../architecture/structure/AutoMovieArchetypeSeesaw";
import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";

/** Units recorded in the model's draw provenance. */
export const SEESAW_UNITS: Readonly<Record<AutoMovieArchetypeSeesaw.Dimension, AutoMovieArchetypeDrawSession.Unit>> = {
  pivot: "m",
  length: "m",
  mass: "kg",
};
