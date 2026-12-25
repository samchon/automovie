import type { IAutoMovieSequenceGap } from "./IAutoMovieSequenceGap";
import type { IAutoMovieSequenceShot } from "./IAutoMovieSequenceShot";

/** One identified occurrence on a sequence track. */
export type IAutoMovieSequenceEntry =
  | IAutoMovieSequenceShot
  | IAutoMovieSequenceGap;
