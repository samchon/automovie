import type { IAutoMovieMotionHumanRoll } from "../templates/interaction/IAutoMovieMotionHumanRoll";

/**
 * Open parameters of the floorRoll lexicon family, keyed by each runtime export
 * name.
 *
 * @todo Waits for the engine to play joint values and contacts on the declared
 *   joints of any limb. Then an identifier of a declaration replaces this word.
 */
export interface IAutoMovieMotionHumanLexiconFloorRollParams {
  /** A forward roll: crouch, roll over the back forward, rise on the feet. */
  forwardRoll: Omit<IAutoMovieMotionHumanRoll.IParams, "direction">;

  /** A backward roll: crouch, roll over the back backward, rise on the feet. */
  backwardRoll: Omit<IAutoMovieMotionHumanRoll.IParams, "direction">;
}
