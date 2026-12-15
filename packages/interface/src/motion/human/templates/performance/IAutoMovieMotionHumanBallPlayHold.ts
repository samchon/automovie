import type { AutoMovieHumanSide } from "../../../../human/anatomy/AutoMovieHumanSide";

/**
 * A possession: a span in which one performer holds the ball without a break,
 * in one hand or both.
 */
export interface IAutoMovieMotionHumanBallPlayHold {
  /** Event discriminant. */
  kind: "hold";

  /** Scene subject id of the holding performer. */
  subject: string;

  /** The hands that hold the ball at some time in the span, left before right. */
  hands: AutoMovieHumanSide[];

  /** Film second the first grip closes. */
  start: number;

  /** Film second the last grip ends. */
  end: number;

  /** Whether the first grip closes on a flight it catches. */
  caught: boolean;
}
