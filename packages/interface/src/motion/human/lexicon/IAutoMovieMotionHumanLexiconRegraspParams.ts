import type { IAutoMovieMotionHumanRegrasp } from "../hand/IAutoMovieMotionHumanRegrasp";

/**
 * Open parameters of the regrasp lexicon family, keyed by each runtime export
 * name.
 *
 * @todo Waits for the engine to play joint values and contacts on the declared
 *   joints of any limb. Then an identifier of a declaration replaces this word.
 */
export interface IAutoMovieMotionHumanLexiconRegraspParams {
  /** A key or a cap turned about its own axis by the wrist, the grip held. */
  twist: Omit<IAutoMovieMotionHumanRegrasp.IParams, "kind">;

  /** The object shifted in the still hand to another of its grips. */
  regrip: Omit<IAutoMovieMotionHumanRegrasp.IParams, "kind">;

  /** A small round object rolled across the fingers. */
  roll: Omit<IAutoMovieMotionHumanRegrasp.IParams, "kind">;
}
