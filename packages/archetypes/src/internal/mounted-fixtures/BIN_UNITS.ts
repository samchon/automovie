import type { AutoMovieArchetypeBin } from "../../architecture/structure/AutoMovieArchetypeBin";
import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";

/** Each dimension's unit, which its band and any model's figure for it share. */
export const BIN_UNITS: Readonly<
  Record<AutoMovieArchetypeBin.Dimension, AutoMovieArchetypeDrawSession.Unit>
> = {
  width: "m",
  depth: "m",
  height: "m",
  top: "m",
  reach: "m",
  handle: "m",
  wheel: "m",
  mass: "kg",
};
