import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanDigitTipCap,
} from "@automovie/interface";

import { humanDigitTipCapApex } from "../../internal/digit/digit-tip-cap/humanDigitTipCapApex";
import { humanDigitTipCapStart } from "../../internal/digit/digit-tip-cap/humanDigitTipCapStart";

/**
 * A digit's tip cap: where the tube's sections end and the rounded tip begins.
 *
 * The tube's section keeps its size to a station, called the cap's start,
 * and closes from there on a round end: the cap starts at the first station
 * where the section's radius is at least the distance left to the apex, so
 * the cap's sphere-like end is tangent to the tube (the radius stops
 * changing there, and the end's radius of curvature equals the tube's). The
 * apex lies on the line's last tangent, at the digit's length from the
 * knuckle.
 *
 * The cap takes the pulp's and the nail fold's seams: the pulp meets it G2
 * on the palmar side, and the nail plate's free edge ends over it
 * (`AutoMovieHumanHandWindow.PULP`, `AutoMovieHumanNailPlate`).
 */
export namespace AutoMovieHumanDigitTipCap {
  /**
   * Arc length where the cap starts; one millimetre before the apex when the
   * radius never reaches the distance left.
   *
   * @param input The cap's inputs.
   */
  export function start(input: IAutoMovieHumanDigitTipCap.IInput): number {
    return humanDigitTipCapStart(input);
  }

  /**
   * The apex: the point the line's last tangent reaches at the digit's length.
   *
   * @param at The line's point at the cap's start, mm.
   * @param tangent The line's unit tangent there.
   * @param cap Arc length of the cap's start, mm.
   * @param length Arc length of the apex, mm.
   */
  export function apex(
    at: Readonly<AutoMovieVector3Tuple>,
    tangent: Readonly<AutoMovieVector3Tuple>,
    cap: number,
    length: number,
  ): AutoMovieVector3Tuple {
    return humanDigitTipCapApex(at, tangent, cap, length);
  }
}
