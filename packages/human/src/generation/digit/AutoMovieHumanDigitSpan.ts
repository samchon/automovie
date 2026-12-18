import { HUMAN_DIGIT_SPAN_KNOTS } from "../../internal/digit/digit-span/HUMAN_DIGIT_SPAN_KNOTS";

/**
 * How a digit's section runs along its three phalanges, as shares of the
 * finger's root half width `w0` (the skin's half width where the finger parts
 * from its neighbours): one share each for the half width, the palmar depth
 * and the dorsal depth, at the web, the PIP, the DIP and the start of the
 * tip's cap.
 */
export namespace AutoMovieHumanDigitSpan {
  /** Provisional mean taper at the web, PIP, DIP and cap start. */
  export const KNOTS = HUMAN_DIGIT_SPAN_KNOTS;
}
