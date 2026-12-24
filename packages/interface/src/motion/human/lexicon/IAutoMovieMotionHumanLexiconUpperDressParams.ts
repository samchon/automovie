import type { IAutoMovieMotionHumanDress } from "../templates/everyday/IAutoMovieMotionHumanDress";
import type { IAutoMovieMotionHumanFasten } from "../templates/everyday/IAutoMovieMotionHumanFasten";
import type { IAutoMovieMotionHumanWardrobe } from "../templates/everyday/IAutoMovieMotionHumanWardrobe";
import type { IAutoMovieMotionHumanTipHat } from "../templates/interaction/IAutoMovieMotionHumanTipHat";

/**
 * Open parameters of the upperDress lexicon family, keyed by each runtime
 * export name.
 *
 * @todo Waits for the engine to play joint values and contacts on the declared
 *   joints of any limb. Then an identifier of a declaration replaces this word.
 */
export interface IAutoMovieMotionHumanLexiconUpperDressParams {
  /** `dress` putting on a `hat`. */
  dressHat: Omit<IAutoMovieMotionHumanDress.IParams, "item">;

  /** `dress` putting on a `glasses`. */
  dressGlasses: Omit<IAutoMovieMotionHumanDress.IParams, "item">;

  /** Tip a worn hat in greeting. */
  tipHat: IAutoMovieMotionHumanTipHat;

  /** Move a garment button through its opening. */
  button: IAutoMovieMotionHumanFasten;

  /** Draw a zipper slider along its track. */
  zip: IAutoMovieMotionHumanFasten;

  /**
   * Dress oneself with a staged garment: a jacket on, a sleeve, the zip or
   * footwear.
   */
  wardrobe: IAutoMovieMotionHumanWardrobe;
}
