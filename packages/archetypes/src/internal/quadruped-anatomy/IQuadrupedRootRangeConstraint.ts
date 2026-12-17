import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IQuadrupedLimbRange } from "./IQuadrupedLimbRange";
import type { IQuadrupedScapulaJoint } from "./IQuadrupedScapulaJoint";

/**
 * A common vertical body-root interval satisfying four fixed limb attachments.
 *
 * Package-private: workspace specs import it from its source path, and the
 * packed export map does not publish it.
 */
/** One fixed attachment and its unchanged model-space terminal target. */
export interface IQuadrupedRootRangeConstraint {
  /** Neutral model-space proximal endpoint, metres. */
  attachment: IAutoMovieVector3;
  /** Unchanged model-space distal endpoint goal, metres. */
  goal: IAutoMovieVector3;
  /** Chain's inclusive radial reach at its current fold, metres. */
  reach: IQuadrupedLimbRange;

  /**
   * The requested carpus or hock fold, degrees, which elax may lower for a
   * swinging limb.
   */
  fold?: number;

  /**
   * A fore limb's shoulder blade, whose turn within range may carry the
   * attachment toward the goal and so raise the upper bound.
   */
  scapula?: IQuadrupedScapulaJoint;

  /**
   * A hind limb's hip on the pelvis (`QuadrupedPelvis`), whose turn within
   * the pelvis's range may carry the attachment toward the goal and so raise
   * the upper bound.
   */
  pelvis?: IQuadrupedScapulaJoint;

  /**
   * The share of a stance's load the hoof bears, 0 to 1: one planted or at a
   * swing's ends, falling to none mid-swing (`QuadrupedSwingGoal`). An
   * unloaded hoof caps the root's height less, by its share of the leg's
   * reach, and falls short of its goal instead; one when absent.
   *
   * @minimum 0
   * @maximum 1
   */
  load?: number;
}
