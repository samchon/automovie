import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { HumanArmSegment } from "../../arm-shape/HumanArmSegment";

/**
 * The record of `ISiteOn`'s site.
 */
export type ISiteOn = {
  /**
   * The other arm's index in the problem.
   */
  arm: number;
  /**
   * Its segment.
   */
  owner: HumanArmSegment;
  /**
   * The point in the segment's frame.
   */
  point: IAutoMovieVector3;
  /**
   * The touched collider's outward normal there, in the segment's frame; none
   * for a grip on an object both hands hold, a closed chain whose contact is
   * held to the point on every axis.
   */
  normal?: IAutoMovieVector3;
  /**
   * The hand's rotation in the segment's frame.
   */
  rotation?: IAutoMovieQuaternion;
};
