import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeBow } from "../../weapons/AutoMovieArchetypeBow";

/** Each dimension's unit, which its band and any model's figure for it share. */
export const BOW_UNITS: Readonly<
  Record<AutoMovieArchetypeBow.Dimension, AutoMovieArchetypeDrawSession.Unit>
> = {
  length: "m",
  depth: "m",
  brace: "m",
  draw: "N",
  nockHeight: "m",
  mass: "kg",
};
