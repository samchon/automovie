import type { AutoMovieVector3Tuple } from "../../geometry/primitive/AutoMovieVector3Tuple";
import type { IAutoMovieHumanHandDigitLawDigitStartValue } from "./IAutoMovieHumanHandDigitLawDigitStartValue";

/**
 * Type contracts exchanged by AutoMovieHumanHandDigitLaw; runtime evaluation
 * remains in Human.
 */
export namespace IAutoMovieHumanHandDigitLaw {
  /**
   * Result of AutoMovieHumanHandDigitLaw.digitAxes. Axes across a digit's line:
   * toward the thumb's side and through the hand.
   */
  export type DigitAxesResult = [AutoMovieVector3Tuple, AutoMovieVector3Tuple];

  /**
   * The start argument of AutoMovieHumanHandDigitLaw.digit. A digit's law from
   * its anchors and its root.
   *
   * @param root Its first ring at the web, for its centre and the sense its
   *   phase turns.
   */
  export type IDigitStart = IAutoMovieHumanHandDigitLawDigitStartValue | null;
}
