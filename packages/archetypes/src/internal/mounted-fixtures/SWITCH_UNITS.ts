import type { AutoMovieArchetypeSwitch } from "../../architecture/structure/AutoMovieArchetypeSwitch";
import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";

/** Each dimension's unit, which its band and any model's figure for it share. */
export const SWITCH_UNITS: Readonly<Record<AutoMovieArchetypeSwitch.Dimension, AutoMovieArchetypeDrawSession.Unit>> = {
  height: "m",
  size: "m",
  width: "m",
  travel: "m",
  mass: "kg",
};
