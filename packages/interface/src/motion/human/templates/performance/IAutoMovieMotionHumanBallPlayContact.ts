import type { IAutoMovieVector3 } from "../../../../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieMotionHumanPropFlight } from "../locomotion/IAutoMovieMotionHumanPropFlight";

/**
 * A contact of the flying ball.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export interface IAutoMovieMotionHumanBallPlayContact {
  /** Event discriminant. */
  kind: "contact";

  /** Film second of the contact. */
  time: number;

  /** What the ball struck. */
  struck: IAutoMovieMotionHumanPropFlight.IStruck;

  /** The contact point on the struck surface, world metres. */
  point: IAutoMovieVector3;

  /** What the contact does to the flight. */
  outcome: IAutoMovieMotionHumanPropFlight.IContact["outcome"];
}
