import type { IAutoMovieDrawnSurfacePoint } from "../inspection/IAutoMovieDrawnSurfacePoint";
import type { IAutoMovieTrackSeed } from "../inspection/IAutoMovieTrackSeed";
import type { IAutoMovieTrackedPoint } from "../inspection/IAutoMovieTrackedPoint";

/**
 * One surface point followed through every output frame of a film.
 *
 * The track exists only in the cut entry its seed frame shows. Frames of every
 * other entry are `ended`, because a cut links no point of one shot to the
 * next.
 */
export interface IAutoMovieControlRecordTrack extends IAutoMovieTrackSeed {
  /** Index of the cut entry the seed frame shows, or null without a cut. */
  entry: number | null;

  /** The nearest opaque surface point drawn at the seed position. */
  surface: IAutoMovieDrawnSurfacePoint;

  /**
   * One state per output frame in index order, read in the same placement and
   * camera the frame's control channels were drawn with.
   */
  samples: IAutoMovieTrackedPoint[];
}
