import type { AutoMovieMotionSampleSide } from "@automovie/interface";

import type { ProjectedRead } from "./ProjectedRead";

/** Bind a projected reader for one approach side. */
export type ProjectedBinding<T> = (
  side: AutoMovieMotionSampleSide,
) => ProjectedRead<T>;
