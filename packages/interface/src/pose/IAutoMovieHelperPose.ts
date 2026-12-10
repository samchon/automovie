import type { IAutoMovieVector3 } from "../geometry/IAutoMovieVector3";
import type { AutoMovieSkinHelperBone } from "../skeleton/AutoMovieSkinHelperBone";

/**
 * The articulation of one helper joint the skeleton declares in `helpers`,
 * such as a tongue segment or an eyelid: clinical degrees on the helper's own
 * axes, as {@link IAutoMovieJointPose} is for a humanoid bone, and a slide of
 * its origin.
 *
 * Each angle is a number or null; null means neutral zero.
 */
export interface IAutoMovieHelperPose {
  /** Which declared helper this articulation applies to. */
  bone: AutoMovieSkinHelperBone;

  /** Degrees about the helper's flexion axis; null is neutral zero. */
  flexion: number | null;

  /** Degrees about the helper's abduction axis; null is neutral zero. */
  abduction: number | null;

  /** Degrees about the helper's twist axis; null is neutral zero. */
  twist: number | null;

  /**
   * Slide of the helper's origin in its parent's frame, metres, added to its
   * rest translation, as a MetaHuman tongue joint slides forward. Omitted or
   * `null`, none.
   */
  translation?: IAutoMovieVector3 | null;
}
