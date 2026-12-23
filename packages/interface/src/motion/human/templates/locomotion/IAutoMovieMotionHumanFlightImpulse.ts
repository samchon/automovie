import type { IAutoMovieVector3 } from "../../../../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieMotionFrameTarget } from "../../../frame/IAutoMovieMotionFrameTarget";

/**
 * A body launched by an impulse, such as a vehicle's hit or a blast.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export interface IAutoMovieMotionHumanFlightImpulse {
  /** The variant's tag. */
  type: "impulse";

  /** The impulse, world newton seconds. */
  impulse: IAutoMovieVector3;

  /**
   * Where it acts on the body; the centre of mass when absent. Off centre, it
   * also turns the body.
   */
  at?: IAutoMovieMotionFrameTarget;
}
