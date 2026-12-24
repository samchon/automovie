import type { IAutoMovieMotionHumanGrip } from "../hand/IAutoMovieMotionHumanGrip";

/**
 * The width of a held part across the hand that closes on it.
 *
 * @todo Waits for the engine's schedule of instants with order and distance
 *   constraints and a law of time between them. Then that schedule, and a
 *   seeded distribution of any parameter, replace this type.
 */
export interface IAutoMovieMotionHumanPhasesGripWidth extends Pick<
  IAutoMovieMotionHumanGrip.IWidth,
  "target" | "side" | "mechanism"
> {
  /** Measure the width across the grip. */
  type: "grip";
}
