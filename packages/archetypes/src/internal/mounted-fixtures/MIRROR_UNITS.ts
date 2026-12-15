import type { AutoMovieArchetypeMirror } from "../../architecture/interior/AutoMovieArchetypeMirror";
import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";

/** Each dimension's unit, which its band and any model's figure for it share. */
export const MIRROR_UNITS: Readonly<
  Record<AutoMovieArchetypeMirror.Dimension, AutoMovieArchetypeDrawSession.Unit>
> = {
  width: "m",
  height: "m",
  bottom: "m",
  frame: "m",
  offset: "m",
  depth: "m",
  mass: "kg",
};
