import { AutoMovieMotionHumanInterrupt } from "../internal/AutoMovieMotionHumanInterrupt";

/*
 * The bounds a stair climb is laid by: its blend and the sole's edge margin.
 */
export namespace climbStairsBounds {
  /*
   * Offset decay time of a cut out of the arrived climb, seconds (a deliberate
   * change of the whole body's action,
   * `AutoMovieMotionHumanInterrupt.BLENDS.deliberate`).
   */
  export const BLEND: number = AutoMovieMotionHumanInterrupt.BLENDS.deliberate;

  /*
   * How much narrower than `stairs.edge` the band around a nosing that asks
   * for clearance is, metres: a planted sole held `stairs.edge` from the
   * nosing lies outside the band, not on its edge.
   */
  export const EDGE_MARGIN: number = 0.003;
}
