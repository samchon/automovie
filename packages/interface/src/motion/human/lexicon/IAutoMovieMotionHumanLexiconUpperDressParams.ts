import type { IAutoMovieMotionHumanDress } from "../templates/everyday/IAutoMovieMotionHumanDress";
import type { IAutoMovieMotionHumanFasten } from "../templates/everyday/IAutoMovieMotionHumanFasten";
import type { IAutoMovieMotionHumanTipHat } from "../templates/interaction/IAutoMovieMotionHumanTipHat";
import type { IAutoMovieMotionHumanWardrobe } from "../templates/everyday/IAutoMovieMotionHumanWardrobe";

/**
 * Open parameters of the upperDress lexicon family, keyed by each runtime
 * export name.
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
