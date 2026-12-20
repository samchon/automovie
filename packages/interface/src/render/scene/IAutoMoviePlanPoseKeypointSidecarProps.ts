import type { IAutoMovieDeliveryCrop } from "../../cinematics/IAutoMovieDeliveryCrop";
import type { IAutoMovieSequenceDisplay } from "../../cinematics/IAutoMovieSequenceDisplay";
import type { IAutoMovieShotDisplay } from "../../cinematics/IAutoMovieShotDisplay";
import type { IAutoMovieMotion } from "../../motion/schedule/IAutoMovieMotion";
import type { IAutoMovieSceneDisplay } from "../../scene/IAutoMovieSceneDisplay";
import type { IAutoMovieSkeleton } from "../../skeleton/IAutoMovieSkeleton";

/**
 * Sequence clock and resolvable scene/motion/skeleton inputs for projected
 * joint records. planPoseKeypointSidecar preserves one row per output frame,
 * skips unresolved actors, and uses full-frame projection unless crop is
 * supplied. Aspect defaults to 16/9 in resolvePoseKeypoints; this declaration
 * performs no numerical admission.
 */
export interface IAutoMoviePlanPoseKeypointSidecarProps {
  /** The cut being rendered. */
  sequence: IAutoMovieSequenceDisplay;

  /** Every shot the cut references; extra shots are ignored. */
  shots: IAutoMovieShotDisplay[];

  /** The staged scenes the shots play over. */
  scenes: readonly IAutoMovieSceneDisplay[];

  /** The motions the shots' performances reference. */
  motions: readonly IAutoMovieMotion[];

  /** The skeletons the motions target. */
  skeletons: readonly IAutoMovieSkeleton[];

  /** Output frames per second, the render clock, not necessarily `sequence.fps`. */
  fps: number;

  /**
   * Render aspect, width over height; `resolvePoseKeypoints` assumes 16/9 when
   * omitted.
   */
  aspect?: number;

  /**
   * Normalized delivery crop the keypoints are expressed in; the whole frame
   * when omitted.
   */
  crop?: IAutoMovieDeliveryCrop;
}
