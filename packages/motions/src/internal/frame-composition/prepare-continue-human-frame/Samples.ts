import type { IAutoMoviePose } from "@automovie/interface";

/** Three poses, nearest first. */
export type Samples = readonly [
  IAutoMoviePose,
  IAutoMoviePose,
  IAutoMoviePose,
];
