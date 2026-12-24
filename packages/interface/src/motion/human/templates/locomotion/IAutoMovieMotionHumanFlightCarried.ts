import type { IAutoMovieVector3 } from "../../../../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieMotionFrameTargetSite } from "../../../frame/IAutoMovieMotionFrameTargetSite";

/**
 * A body that keeps the velocity it already has, as one that leaves a swing's
 * seat or a horse, or lets go of a rope.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export interface IAutoMovieMotionHumanFlightCarried {
  /** The variant's tag. */
  type: "carried";

  /**
   * The support that carried the body until the flight opens. The motion
   * beneath the flight, such as a released swing, when absent.
   */
  by?: IAutoMovieMotionFrameTargetSite;

  /** The velocity a push adds in the support's frame, m/s. None when absent. */
  push?: IAutoMovieVector3;
}
