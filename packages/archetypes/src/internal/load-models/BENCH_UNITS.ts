import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeBench } from "../../models/gym/AutoMovieArchetypeBench";

/** Each dimension's unit, which its band and any model's figure for it share. */
export const BENCH_UNITS: Readonly<
  Record<AutoMovieArchetypeBench.Dimension, AutoMovieModelUnit>
> = {
  length: "m",
  width: "m", leg: "m", pad: "m", inset: "m", seat: "m",
  height: "m",
  mass: "kg",
};
