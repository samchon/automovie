import type { IAutoMovieVector3 } from "../../../geometry/primitive/IAutoMovieVector3";
import type { AutoMovieHumanoidBone } from "../../../skeleton/AutoMovieHumanoidBone";
import type { IAutoMovieMotionHumanPreparedTrackBase } from "./IAutoMovieMotionHumanPreparedTrackBase";

/**
 * A bone whose axis is kept on a fixed world direction while the body beneath
 * moves, such as a hand that keeps a full cup upright. The bone's own joint
 * turns by the shortest arc that brings the axis there.
 *
 * @todo Waits for the engine's schedule of instants with order and distance
 *   constraints and a law of time between them. Then that schedule, and a
 *   seeded distribution of any parameter, replace this type.
 */
export interface IAutoMovieMotionHumanPreparedLevel
  extends IAutoMovieMotionHumanPreparedTrackBase {
  /** The variant's tag. */
  type: "level";

  /** The bone. */
  bone: AutoMovieHumanoidBone;

  /** The axis kept, in the bone's own frame, unit length. */
  axis: IAutoMovieVector3;

  /** The world direction it is kept on, unit length. */
  toward: IAutoMovieVector3;
}
