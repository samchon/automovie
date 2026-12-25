import type { AutoMovieHumanHairColor } from "../skin/AutoMovieHumanHairColor";
import type { IAutoMovieHumanHairPigment } from "../skin/IAutoMovieHumanHairPigment";

/** Eyelashes along the lid margins. */
export interface IAutoMovieHumanEyelash {
  /** Lash colour as a word or as what makes it. */
  color: AutoMovieHumanHairColor | IAutoMovieHumanHairPigment;

  /**
   * Length of the longest upper lash, millimetres; natural lashes rarely exceed
   * 12 mm (Aumond and Bitton 2018, J Optom 11(4):211-222).
   *
   * @minimum 0
   * @maximum 15
   */
  length: number;

  /**
   * Upper lashes on a millimetre of the lid's margin; omitted, 5.05. The lower lid
   * keeps its ratio to the upper one.
   *
   * @minimum 0.5
   * @maximum 15
   */
  perMm?: number;

  /**
   * Turn of an upper lash from its root to its tip, degrees; omitted, 63. The lower
   * lid keeps its ratio to the upper one.
   *
   * @minimum 0
   * @maximum 180
   */
  curlDeg?: number;
}
