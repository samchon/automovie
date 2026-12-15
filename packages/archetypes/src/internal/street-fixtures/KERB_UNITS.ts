import type { AutoMovieArchetypeKerb } from "../../architecture/structure/AutoMovieArchetypeKerb";
import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";

/** Each dimension's unit, which its band and any model's figure for it share. */
export const KERB_UNITS: Readonly<
  Record<AutoMovieArchetypeKerb.Dimension, AutoMovieArchetypeDrawSession.Unit>
> = {
  height: "m",
  depth: "m",
  length: "m",
  mass: "kg",
};
