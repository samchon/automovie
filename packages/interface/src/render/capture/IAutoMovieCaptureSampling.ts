import type { IAutoMovieCaptureSamplingEven } from "./IAutoMovieCaptureSamplingEven";
import type { IAutoMovieCaptureSamplingExplicit } from "./IAutoMovieCaptureSamplingExplicit";
import type { IAutoMovieCaptureSamplingMovement } from "./IAutoMovieCaptureSamplingMovement";

/**
 * The seconds a capture draws besides its event windows.
 *
 * `even` samples `[from, to)` every `1 / rate` seconds, each sample moved to
 * the nearest frame of the subject's grid so it is a frame the subject encodes;
 * `to` null runs to the subject's end. `at` draws the given seconds exactly as
 * written. `movement` draws the frames that show what moves; the host asks the
 * drawn subject for them and plans them as `at`.
 *
 * The parser admits nonnegative seconds, a positive rate and a nonempty
 * explicit list; frame planning checks the subject's duration and grid. The
 * list is caller-owned and borrowed by planning.
 */
export type IAutoMovieCaptureSampling =
  | IAutoMovieCaptureSamplingEven
  | IAutoMovieCaptureSamplingExplicit
  | IAutoMovieCaptureSamplingMovement;
