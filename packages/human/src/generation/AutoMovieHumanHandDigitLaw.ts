import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanArmPrior,
  IAutoMovieHumanHandDigit,
  IAutoMovieHumanHandDigitLaw,
} from "@automovie/interface";

import * as implementation from "../internal/digit/humanHandDigitLaw";

/**
 * A digit's law in the hand form's axes: the centre line through its anchors,
 * the width and depth of its sections along it, and the rounded tip's apex,
 * where the radius equals the length left to the apex.
 */
export namespace AutoMovieHumanHandDigitLaw {
  /** A digit's line at a length from its root. */
  export function linePoint(
    d: IAutoMovieHumanHandDigit,
    s: number,
  ): AutoMovieVector3Tuple {
    return implementation.linePoint(d, s);
  }

  /** A digit's unit tangent toward its tip. */
  export function lineTangent(
    d: IAutoMovieHumanHandDigit,
    s: number,
  ): AutoMovieVector3Tuple {
    return implementation.lineTangent(d, s);
  }

  /** Axes across a digit's line: toward the thumb's side and through the hand. */
  export function digitAxes(
    t: AutoMovieVector3Tuple,
  ): IAutoMovieHumanHandDigitLaw.DigitAxesResult {
    return implementation.digitAxes(t);
  }

  /**
   * A digit's law from its anchors and its root.
   *
   * @param root Its first ring at the web, for its centre and the sense its phase
   *   turns.
   */
  export function digit(
    source: IAutoMovieHumanArmPrior.IDigit,
    root: AutoMovieVector3Tuple[],
    start: IAutoMovieHumanHandDigitLaw.IDigitStart | undefined = undefined,
  ): IAutoMovieHumanHandDigit {
    return implementation.digit(source, root, start);
  }
}
