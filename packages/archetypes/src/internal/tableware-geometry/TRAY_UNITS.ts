import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeTray } from "../../props/household/AutoMovieArchetypeTray";

/** Each dimension's unit, which its band and any model's figure for it share. */
export const TRAY_UNITS: Readonly<
  Record<AutoMovieArchetypeTray.Dimension, AutoMovieArchetypeDrawSession.Unit>
> = {
  width: "m",
  depth: "m",
  height: "m",
  mass: "kg",
};
