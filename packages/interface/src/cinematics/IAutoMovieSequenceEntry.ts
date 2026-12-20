import type { IAutoMovieSequenceGap } from "./IAutoMovieSequenceGap";
import type { IAutoMovieSequenceShot } from "./IAutoMovieSequenceShot";

/** One identified occurrence. OpenTimelineIO 363d71e8a986 track.cpp:51–92. */
export type IAutoMovieSequenceEntry =
  | IAutoMovieSequenceShot
  | IAutoMovieSequenceGap;
