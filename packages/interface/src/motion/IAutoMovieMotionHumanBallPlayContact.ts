import type { IAutoMovieVector3 } from "../geometry/IAutoMovieVector3";
import type { IAutoMovieMotionHumanPropFlight } from "./IAutoMovieMotionHumanPropFlight";

/** A contact of the flying ball. */
export interface IAutoMovieMotionHumanBallPlayContact {
  /** Event discriminant. */
  kind: "contact";

  /** Film second of the contact. */
  seconds: number;

  /** What the ball struck. */
  struck: IAutoMovieMotionHumanPropFlight.IStruck;

  /** The contact point on the struck surface, world metres. */
  point: IAutoMovieVector3;

  /** What the contact does to the flight. */
  outcome: IAutoMovieMotionHumanPropFlight.IContact["outcome"];
}
