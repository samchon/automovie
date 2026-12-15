import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeBox } from "../../props/container/AutoMovieArchetypeBox";

/** Each box dimension's unit, which its band shares. */
export const BOX_UNITS: Readonly<
  Record<AutoMovieArchetypeBox.Dimension, AutoMovieArchetypeDrawSession.Unit>
> = {
  width: "m",
  height: "m",
  depth: "m",
  mass: "kg",
};
