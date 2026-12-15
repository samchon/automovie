import type { AutoMovieArchetypeTap } from "../../architecture/interior/AutoMovieArchetypeTap";
import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";

/** Each dimension's unit, which its band and any model's figure for it share. */
export const TAP_UNITS: Readonly<
  Record<AutoMovieArchetypeTap.Dimension, AutoMovieArchetypeDrawSession.Unit>
> = {
  height: "m",
  diameter: "m",
  reach: "m",
  outlet: "m",
  mass: "kg",
};
