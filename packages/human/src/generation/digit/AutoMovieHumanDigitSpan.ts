import type {
  IAutoMovieHumanDigitSection,
  IAutoMovieHumanDigitSpan,
} from "@automovie/interface";

import { HUMAN_DIGIT_SPAN_KNOTS } from "../../internal/digit/digit-span/HUMAN_DIGIT_SPAN_KNOTS";
import { humanDigitSpanShape } from "../../internal/digit/digit-span/humanDigitSpanShape";

/**
 * A phalanx's span: how a digit's section shape runs along one bone, in
 * normalised coordinates of that bone, with optional measurements for each ray.
 *
 * A digit has three spans, each on its own bone with its own axis: the
 * proximal phalanx from the web to the PIP, the middle phalanx from the PIP
 * to the DIP, and the distal phalanx from the DIP to where the tip rounds.
 * The section shape at a station is a share of the finger's root half width
 * `w0` (the skin's half width where the finger parts from its neighbours):
 * one share each for the half width, the palmar depth and the dorsal depth,
 * given at four stations along the finger, the web, the PIP, the DIP and the
 * start of the tip's cap. Measured profiles use a shape-preserving cubic with
 * shared slopes through the joints. In this reader the phalanges have unit
 * length. AutoMovieHumanDigitProfile.span uses measured station distances.
 *
 * Without readings the provisional mean taper uses Catmull-Rom interpolation
 * in normalized bone coordinates for compatibility.
 */
export namespace AutoMovieHumanDigitSpan {
  /** Provisional mean taper at the web, PIP, DIP and cap start. */
  export const KNOTS = HUMAN_DIGIT_SPAN_KNOTS;

  /**
   * The section shape at a share along a phalanx.
   *
   * @param input The finger's root.
   * @param phalanx Which bone.
   * @param sigma Share of the way along the phalanx's bone, 0 at its proximal joint and 1 at its distal one.
   */
  export function shape(
    input: IAutoMovieHumanDigitSpan.IInput,
    phalanx: IAutoMovieHumanDigitSpan.Phalanx,
    sigma: number,
  ): IAutoMovieHumanDigitSection.IShape {
    return humanDigitSpanShape(input, phalanx, sigma);
  }
}
