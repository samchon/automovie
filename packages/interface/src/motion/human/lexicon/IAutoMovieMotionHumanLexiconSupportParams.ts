import type { IAutoMovieMotionHumanSupport } from "../support/IAutoMovieMotionHumanSupport";
import type { IAutoMovieMotionHumanAssistedTransfer } from "../templates/interaction/IAutoMovieMotionHumanAssistedTransfer";
import type { IAutoMovieMotionHumanAidWalk } from "../templates/locomotion/IAutoMovieMotionHumanAidWalk";

/**
 * Open parameters of the support lexicon family, keyed by each runtime export
 * name.
 *
 * @todo Waits for the engine to play joint values and contacts on the declared
 *   joints of any limb. Then an identifier of a declaration replaces this word.
 */
export interface IAutoMovieMotionHumanLexiconSupportParams {
  /**
   * Scramble up onto a ledge: the palms on its top, a knee up onto its edge,
   * the other foot up, standing on it.
   */
  scramble: IAutoMovieMotionHumanSupport.IRow;

  /**
   * Slide off a table's edge: seated upright on it with the hands beside the
   * seat, the feet down to the floor, standing.
   */
  slideOff: IAutoMovieMotionHumanSupport.IRow;

  /** Walk leaning on a held aid, a cane or a walker (`aidWalk`). */
  HumanAidWalk: IAutoMovieMotionHumanAidWalk;

  /**
   * Move a helped person from one seat to another, a helper's arms bearing them
   * (`assistedTransfer`).
   */
  HumanAssistedTransfer: IAutoMovieMotionHumanAssistedTransfer.IRoleParams;
}
