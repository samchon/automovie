import type {
  prepareOwn as autoMovieMotionHumanAuditTangleMarginPrepareOwn,
} from "../../collider-audit/auto-movie-motion-human-audit-tangle-margin/prepareOwn";
import type {
  prepareMotionHumanAuditDepths,
} from "../../collider-audit/prepareMotionHumanAuditDepths";

/**
 * One hand part's two readings against the thigh: its own probes in the
 * thigh and the thigh's probes in it.
 */
export interface IRead {
  /**
   * The hand part's collider index.
   */
  hand: number;

  /**
   * The hand's probes in the thigh.
   */
  own: ReturnType<typeof autoMovieMotionHumanAuditTangleMarginPrepareOwn>;

  /**
   * The thigh's probes in the hand.
   */
  back: ReturnType<typeof autoMovieMotionHumanAuditTangleMarginPrepareOwn>;

  /**
   * The depth reader of the hand part's shapes, at one placement of it.
   */
  inHand: ReturnType<typeof prepareMotionHumanAuditDepths>;
}
