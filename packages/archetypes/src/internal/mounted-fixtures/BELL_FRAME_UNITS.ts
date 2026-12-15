import type { AutoMovieArchetypeBellFrame } from "../../architecture/structure/AutoMovieArchetypeBellFrame";
import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";

/** Model lengths are metres and mass is kilograms. */
export const BELL_FRAME_UNITS: Readonly<Record<AutoMovieArchetypeBellFrame.Dimension, AutoMovieArchetypeDrawSession.Unit>> = {
  width: "m",
  depth: "m",
  height: "m",
  mass: "kg",
};
