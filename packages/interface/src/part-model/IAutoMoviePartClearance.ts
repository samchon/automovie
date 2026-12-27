import type { IAutoMoviePartBlocked } from "./IAutoMoviePartBlocked";
import type { IAutoMoviePartClear } from "./IAutoMoviePartClear";

/** Conclusive moving-clearance verdict over a requested playback interval. */
export type IAutoMoviePartClearance =
  | IAutoMoviePartClear
  | IAutoMoviePartBlocked;
