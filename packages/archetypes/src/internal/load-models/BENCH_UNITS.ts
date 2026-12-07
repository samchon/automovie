import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeBench } from "../../gym/AutoMovieArchetypeBench";

/** Each dimension's unit, which its band and any model's figure for it share. */
export const BENCH_UNITS: Readonly<
  Record<AutoMovieArchetypeBench.Dimension, AutoMovieArchetypeDrawSession.Unit>
> = {
  length: "m",
  width: "m",
  height: "m",
  mass: "kg",
};
