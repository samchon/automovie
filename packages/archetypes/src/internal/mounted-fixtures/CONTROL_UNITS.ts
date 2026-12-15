import type { AutoMovieArchetypeControl } from "../../architecture/interior/AutoMovieArchetypeControl";
import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";

/** Each dimension's unit, which its band and any model's figure for it share. */
export const CONTROL_UNITS: Readonly<
  Record<AutoMovieArchetypeControl.Dimension, AutoMovieArchetypeDrawSession.Unit>
> = {
  height: "m",
  length: "m",
  knob: "m",
  arm: "m",
  hub: "m",
  bore: "m",
  mass: "kg",
};
