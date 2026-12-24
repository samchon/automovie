import type { IAutoMovieMotionHumanSeated } from "../templates/locomotion/IAutoMovieMotionHumanSeated";

/**
 * A body seated on something.
 *
 * @todo Waits for the engine to play a declaration of joint tracks, contacts
 *   and constraints over any rig. Then that declaration replaces this type, and
 *   the name of an act is only its title.
 */
export interface IAutoMovieMotionHumanBaseSeated {
  /** The discriminator. */
  kind: "seated";

  /**
   * The seat sat on, as the action that sat down declared it. Absent when the
   * body is seated by an action that declares no base, which only its seat
   * contact shows.
   */
  seat?: IAutoMovieMotionHumanSeated.ISeat;
}
