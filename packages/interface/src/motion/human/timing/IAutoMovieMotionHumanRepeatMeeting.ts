import type { IAutoMovieMotionHumanMeeting } from "../templates/interaction/IAutoMovieMotionHumanMeeting";

/**
 * A meeting's shared point oscillated (a handshake's pump): the acting
 * performer's role contact frame moved along world up and back each cycle.
 * The point that strokes is the command's `effector`.
 *
 * Every role of the meeting repeats it in its own act over the same film
 * window, so its cycles are equal shares of that window at the nominal
 * amplitude, with no performer's scatter: the joined hands move as one.
 *
 * @todo Waits for the engine's schedule of instants with order and distance
 *   constraints and a law of time between them. Then that schedule, and a
 *   seeded distribution of any parameter, replace this type.
 */
export interface IAutoMovieMotionHumanRepeatMeeting {
  /** The variant's tag: `meeting`. */
  type: "meeting";
  /** The shared meeting, which places the acting performer in a role. */
  meeting: IAutoMovieMotionHumanMeeting.IShared;
  /**
   * The travel along world up at each cycle's turn, metres; negative pumps
   * down first.
   */
  amplitude: number;
}
