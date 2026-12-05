import type { IAutoMovieMotionHumanAuditTangle } from "@automovie/interface";

/**
 * What one pair of segments read at an instant.
 */
export interface IReading {
  /**
   * The pair's index.
   */
  index: number;

  /**
   * How far the two can travel, beyond the depth recorded for the pair, before
   * it can add to its record, metres.
   */
  base: number;

  /**
   * Whether the two are apart, the base then their gap alone.
   */
  apart: boolean;

  /**
   * The depth it read, metres.
   */
  depth: number;

  /**
   * The pair, where its depth passes the nanometre.
   */
  pair?: IAutoMovieMotionHumanAuditTangle.IPair;
}
