import type { IAutoMovieMotionHumanJuggle } from "@automovie/interface";

/**
 * What a pattern's times are solved from.
 */
export interface IJuggleTimingProps {
  /**
   * The pattern.
   */
  pattern: IAutoMovieMotionHumanJuggle.Pattern;
  /**
   * How many balls it juggles.
   */
  balls: number;
  /**
   * The throw's height, metres.
   */
  height: number;
  /**
   * The dwell ratio, `D / (D + V)`.
   */
  ratio: number;
  /**
   * The least vacancy a hand needs to reach its catch, seconds.
   */
  vacancy: number;
}
