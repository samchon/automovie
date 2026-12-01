import type { IAutoMovieFilmTimeFrame } from "./IAutoMovieFilmTimeFrame";
import type { IAutoMovieFilmTimeSeconds } from "./IAutoMovieFilmTimeSeconds";

/**
 * One nonnegative film time authored as a frame index or frame-grid second.
 *
 * Each value selects one representation. Engine film-time measurement resolves
 * it against the current timeline's clock and rejects mixed representations,
 * off-grid seconds, out-of-range frames and frames with no segment owner.
 */
export type IAutoMovieFilmTime =
  | IAutoMovieFilmTimeFrame
  | IAutoMovieFilmTimeSeconds;
