import type { IAutoMovieMotionFrameTarget } from "../../frame/IAutoMovieMotionFrameTarget";

/**
 * The straight-line distance between two frames' origins, measured at the
 * action's start, for a movement from one contact to the next.
 *
 * @todo Waits for the engine's schedule of instants with order and distance
 *   constraints and a law of time between them. Then that schedule, and a
 *   seeded distribution of any parameter, replace this type.
 */
export interface IAutoMovieMotionHumanPhasesFrameTravel {
  /** Measure the distance between two frames. */
  type: "frames";

  /** Where the movement departs. */
  from: IAutoMovieMotionFrameTarget;

  /** Where it arrives. */
  to: IAutoMovieMotionFrameTarget;
}
