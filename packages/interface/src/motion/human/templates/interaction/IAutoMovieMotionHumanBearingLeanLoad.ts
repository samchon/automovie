/**
 * A bearing's load from the trunk leaning on it
 * (`IAutoMovieMotionHumanBearing.IBear.load`): two backs leaning on each other.
 * The load is the head, arms and trunk's share of body mass times the tangent
 * of the trunk's lean from upright at the window's start (Winter 2009,
 * Biomechanics and Motor Control of Human Movement, Table 4.1).
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export interface IAutoMovieMotionHumanBearingLeanLoad {
  /** The variant's tag. */
  type: "lean";
}
