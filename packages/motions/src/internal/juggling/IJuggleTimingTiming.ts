/**
 * A pattern's times.
 */
export interface IJuggleTimingTiming {
  /**
   * The throw's flight, seconds.
   */
  flight: number;
  /**
   * How long a hand holds a ball, seconds.
   */
  dwell: number;
  /**
   * How long a hand is empty, seconds.
   */
  vacancy: number;
  /**
   * The least height whose vacancy is the least asked, metres.
   */
  least: number;
}
