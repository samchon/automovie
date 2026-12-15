import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeCue } from "../../sport/equipment/AutoMovieArchetypeCue";

/** Each cue dimension's unit. */
export const CUE_UNITS: Readonly<
  Record<AutoMovieArchetypeCue.Dimension, AutoMovieArchetypeDrawSession.Unit>
> = {
  length: "m",
  butt: "m",
  tip: "m",
  mass: "kg",
};
