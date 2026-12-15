import type { AutoMovieArchetypeBar } from "../../architecture/structure/AutoMovieArchetypeBar";
import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";

/** Each dimension's unit, which its band and any model's figure for it share. */
export const BAR_UNITS: Readonly<
  Record<AutoMovieArchetypeBar.Dimension, AutoMovieArchetypeDrawSession.Unit>
> = {
  height: "m",
  diameter: "m",
  length: "m",
  mass: "kg",
};
