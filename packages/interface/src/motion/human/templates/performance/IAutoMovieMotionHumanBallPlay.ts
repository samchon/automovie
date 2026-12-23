import type { IAutoMovieVector3 } from "../../../../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieMotionHumanBallPlayContact } from "./IAutoMovieMotionHumanBallPlayContact";
import type { IAutoMovieMotionHumanBallPlayDisc } from "./IAutoMovieMotionHumanBallPlayDisc";
import type { IAutoMovieMotionHumanBallPlayHold } from "./IAutoMovieMotionHumanBallPlayHold";
import type { IAutoMovieMotionHumanBallPlayLaunch } from "./IAutoMovieMotionHumanBallPlayLaunch";
import type { IAutoMovieMotionHumanBallPlayRectangle } from "./IAutoMovieMotionHumanBallPlayRectangle";

/**
 * The play of one ball through a placed performance: every hold, launch and
 * contact of the same prop in film order, from which a sport credits its result
 * (a point, a goal, a catch, a fault).
 *
 * Holds come from the grips of the performers' actions, launches and contacts
 * from the prop's engine flights (`IAutoMovieMotionHumanPropFlight`). A contact
 * is recorded only while its flight still owns the ball, so a catch or a stroke
 * that takes the ball ends the flight's contacts.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export interface IAutoMovieMotionHumanBallPlay {
  /** Scene subject id of the ball. */
  ball: string;

  /** Holds, launches and contacts sorted by their first film second. */
  events: IAutoMovieMotionHumanBallPlay.IEvent[];
}

/** The events of a ball's play and the gates a credited ball passes. */
export namespace IAutoMovieMotionHumanBallPlay {
  /** One event of the play. */
  export type IEvent =
    | IAutoMovieMotionHumanBallPlayHold
    | IAutoMovieMotionHumanBallPlayLaunch
    | IAutoMovieMotionHumanBallPlayContact;

  /** A planar region a credited ball crosses. */
  export type IGate =
    | IAutoMovieMotionHumanBallPlayDisc
    | IAutoMovieMotionHumanBallPlayRectangle;

  /** The first crossing of a gate. */
  export interface ICrossing {
    /** Film second of the crossing. */
    time: number;

    /** The tested point on the gate plane, world metres. */
    point: IAutoMovieVector3;
  }
}
