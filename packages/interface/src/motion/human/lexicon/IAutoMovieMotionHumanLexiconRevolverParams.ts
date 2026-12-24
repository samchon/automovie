import type { IAutoMovieMotionHumanOperate } from "../templates/interaction/IAutoMovieMotionHumanOperate";

/**
 * Open parameters of the revolver lexicon family, keyed by each runtime export
 * name: a revolver's handling.
 *
 * @todo Waits for the engine to play joint values and contacts on the declared
 *   joints of any limb. Then an identifier of a declaration replaces this word.
 */
export interface IAutoMovieMotionHumanLexiconRevolverParams {
  /** Cock the hammer with the thumb. */
  cock: IAutoMovieMotionHumanOperate.IParams;

  /** Fan the hammer with the other palm. */
  fanHammer: IAutoMovieMotionHumanOperate.IParams;

  /** Open the loading gate. */
  openGate: IAutoMovieMotionHumanOperate.IParams;

  /** Load a cartridge into the chamber at the gate. */
  loadChamber: IAutoMovieMotionHumanOperate.IParams;

  /** Close the loading gate. */
  closeGate: IAutoMovieMotionHumanOperate.IParams;
}
