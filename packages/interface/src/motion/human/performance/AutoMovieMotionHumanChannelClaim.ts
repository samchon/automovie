import type { AutoMovieHumanDigit } from "../hand/AutoMovieHumanDigit";
import type { AutoMovieMotionHumanChannel } from "./AutoMovieMotionHumanChannel";

/**
 * A motion ownership claim for a whole body channel, one digit, or the
 * supported trunk turn. Action composition uses this vocabulary for claims,
 * yields and overlap checks.
 *
 * @todo Waits for the engine's schedule of instants with order and distance
 *   constraints and a law of time between them. Then that schedule, and a
 *   seeded distribution of any parameter, replace this type.
 */
export type AutoMovieMotionHumanChannelClaim =
  | AutoMovieMotionHumanChannel
  | AutoMovieHumanDigit
  | "trunkTurn";
