import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";

import { prepareDanceSpin } from "../internal/dance/prepareDanceSpin";

/** Partner-dance templates: spins and turns on the spot. */
export namespace AutoMovieMotionHumanDance {
  /** A spin's parameters. */
  export interface ISpin {
    /** Whole revolutions, 1 or more; 1 when absent. */
    turns?: number;

    /** The way the body turns, seen from above; `right` (clockwise) when absent. */
    direction?: AutoMovieHumanSide;
  }

  /** An underarm turn's parameters. */
  export interface IUnderarmTurn extends ISpin {
    /** The partner whose opposite palm the raised hand holds; the hand rises overhead alone when absent. */
    partner?: string;

    /** The raised hand; `right` when absent. */
    hand?: AutoMovieHumanSide;
  }

  /**
   * Spin on the spot through whole revolutions and come back to the heading.
   *
   * The body turns on the ball of the foot on the turning side, the other foot
   * free, about world +Y by a full turn per revolution
   * (`AutoMovieMotionHumanStep.shuffle`), from a standing entry that stays
   * where it stood (`AutoMovieMotionHumanBase.entered`). Events: `spun`, the
   * decisive instant, after 0.2 s of preparation and 0.8 s per revolution, and
   * the end 0.3 s later; provisional seconds, scaled by the manner.
   *
   * @param context The standing performer, `turns` and `direction`.
   * @returns The prepared spin.
   * @throws {AutoMovieMotionHumanRefusal} `parameter` (axis `turns`) for
   *   fewer than one or a fractional number of revolutions, and the step's
   *   refusals.
   * @mechanics delegated
   */
  export function spin(
    context: IAutoMovieMotionHumanActionContext<ISpin>,
  ): IAutoMovieMotionHumanPrepared {
    return prepareDanceSpin(context, {
      turns: context.params.turns,
      direction: context.params.direction,
    });
  }

  /**
   * Turn under a raised hand, as `spin` with the hand held overhead.
   *
   * Through the revolutions the raised hand holds the partner's opposite palm,
   * read live, or rises three head radii above the head when there is no
   * partner (`AutoMovieMotionHumanReach.arm`), and returns by the end.
   *
   * @param context The standing performer, `partner`, `hand`, `turns` and
   *   `direction`.
   * @returns The prepared turn.
   * @throws {AutoMovieMotionHumanRefusal} As `spin`, and the reach's `reach`
   *   when the partner's palm is beyond the raised arm.
   * @mechanics delegated
   */
  export function underarmTurn(
    context: IAutoMovieMotionHumanActionContext<IUnderarmTurn>,
  ): IAutoMovieMotionHumanPrepared {
    return prepareDanceSpin(context, {
      turns: context.params.turns,
      direction: context.params.direction,
      hand: context.params.hand ?? "right",
      partner: context.params.partner,
    });
  }
}
