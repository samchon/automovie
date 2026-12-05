import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

/**
 * A profile joint with its child segment.
 */
export interface ILink {
  /**
   * The joint.
   */
  joint: IAutoMovieMotionHumanBody["profile"]["joints"][number];

  /**
   * The segment it carries.
   */
  segment: IAutoMovieMotionHumanBody["profile"]["segments"][number];

  /**
   * Whether the arm room reads that segment's colliders.
   */
  read: boolean;

  /**
   * The joints that segment carries.
   */
  below: ILink[];
}
