import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

/**
 * What the arms are fitted from.
 */
export interface IProps {
  /**
   * The performer's body.
   */
  body: IAutoMovieMotionHumanBody;

  /**
   * The law's posture at a second, every held arm's goal on its control.
   */
  posture: (t: number) => IAutoMovieMotionHumanPosture;

  /**
   * The held arms.
   */
  sides: readonly AutoMovieHumanSide[];

  /**
   * The instants fitted, seconds from the plan's start, ascending.
   */
  instants: readonly number[];

  /**
   * Whether the span repeats: its last instant is its first again, one
   * period on, and takes the first fit's arm, so a replay wraps without a
   * step.
   */
  loop?: boolean;

  /**
   * The arm that passes beneath the other where two held hands cross (a
   * sculler's right, under the leading left): after both arms are fitted
   * as a pair, it is fitted again on the pose with the other arm placed,
   * which it keeps clear of (`fitHumanLimb`). None when
   * absent.
   */
  beneath?: AutoMovieHumanSide;

  /**
   * The law's posture at a second as a sample reads it, each held arm's goal
   * without the elbow place its seed makes unread; `posture` when absent.
   */
  shown?: (t: number) => IAutoMovieMotionHumanPosture;
}
