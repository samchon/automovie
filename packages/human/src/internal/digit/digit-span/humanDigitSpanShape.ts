import type {
  IAutoMovieHumanDigitSection,
  IAutoMovieHumanDigitSpan,
} from "@automovie/interface";

import { humanSeamHermite } from "../../seam/seam/humanSeamHermite";
import { HUMAN_DIGIT_SPAN_KNOTS } from "./HUMAN_DIGIT_SPAN_KNOTS";

/**
 * The section shape at a share along a phalanx.
 *
 * @param input The finger's root.
 * @param phalanx Which bone.
 * @param sigma Share of the way along the phalanx's bone, 0 at its proximal joint and 1 at its distal one.
 */
export function humanDigitSpanShape(
  input: IAutoMovieHumanDigitSpan.IInput,
  phalanx: IAutoMovieHumanDigitSpan.Phalanx,
  sigma: number,
): IAutoMovieHumanDigitSection.IShape {
  const i: number = START[phalanx];
  const u: number = Math.min(1, Math.max(0, sigma));
  function at(key: keyof IAutoMovieHumanDigitSpan.IKnot): number {
    // The four stations around the phalanx, the outer two held at the ends,
    // and the mean slope at each end of the phalanx (a Catmull-Rom).
    const v: number[] = [-1, 0, 1, 2].map(
      (o: number): number =>
        HUMAN_DIGIT_SPAN_KNOTS[Math.min(HUMAN_DIGIT_SPAN_KNOTS.length - 1, Math.max(0, i + o))]![key],
    );

    return humanSeamHermite(
      [v[1]!],
      [(v[2]! - v[0]!) / 2],
      [v[2]!],
      [(v[3]! - v[1]!) / 2],
      u,
    )[0]!;
  }
  const w: number = input.root * at("width");
  const palmar: number = input.root * at("palmar");
  const dorsal: number = input.root * at("dorsal");

  return {
    width: w,
    palmar,
    dorsal,
    side: (w * w) / (palmar * dorsal),
    palmarApex: input.apex,
    dorsalApex: input.apex,
  };
}

/**
 * The knot index at each phalanx's start.
 */
const START: Record<IAutoMovieHumanDigitSpan.Phalanx, number> = {
  proximal: 0,
  middle: 1,
  distal: 2,
};
