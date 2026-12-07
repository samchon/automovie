import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeKerb } from "../../architecture/AutoMovieArchetypeKerb";

/** Each dimension's unit, which its band and any model's figure for it share. */
export const KERB_UNITS: Readonly<
  Record<AutoMovieArchetypeKerb.Dimension, AutoMovieArchetypeDrawSession.Unit>
> = {
  height: "m",
  depth: "m",
  length: "m",
  mass: "kg",
};
