import type { IAutoMovieVector3 } from "../../geometry/primitive/IAutoMovieVector3";
import type { AutoMovieHumanoidBone } from "../../skeleton/AutoMovieHumanoidBone";

/**
 * Surface frame along the segment from a bone to a direct child.
 *
 * @todo Waits for the engine to aim at a site on any link or at a point of any
 *   surface. Then that frame replaces this target.
 */
export interface IAutoMovieMotionFrameTargetSegmentSkin {
  type: "place";
  name: "segmentSkin";
  entity?: string;
  bone: AutoMovieHumanoidBone;
  child: AutoMovieHumanoidBone;
  /** Outward approach direction in the bone frame. */
  outward: IAutoMovieVector3;
  /**
   * Distance from the child back toward its parent, in hand lengths.
   *
   * @minimum 0
   */
  inset: number;
}
