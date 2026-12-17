import type {
  IAutoMovieHumanDigitSection,
  IAutoMovieHumanDigitSpan,
} from "@automovie/interface";

import { humanSeamHermite } from "../../seam/seam/humanSeamHermite";
import { HUMAN_DIGIT_SPAN_KNOTS } from "./HUMAN_DIGIT_SPAN_KNOTS";
import { prepareHumanMeasuredSpan } from "./prepareHumanMeasuredSpan";
import { validateHumanDigitSpanKnots } from "./validateHumanDigitSpanKnots";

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
  const knots: IAutoMovieHumanDigitSpan.Knots | undefined = input.knots;
  if (knots !== undefined) validateHumanDigitSpanKnots(knots);
  if (
    !(input.root > 0 &&
    Number.isFinite(input.root)) ||
    !Number.isFinite(sigma) ||
    !Number.isFinite(input.apex)
  )
    throw new Error("A digit section requires a positive root and finite inputs");
  const i: number = phalanx === "proximal" ? 0 : phalanx === "middle" ? 1 : 2;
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
  const scale: number = input.root / (knots ?? HUMAN_DIGIT_SPAN_KNOTS)[0].width;
  const [w, palmar, dorsal]: [number, number, number] = knots === undefined
    ? [scale * at("width"), scale * at("palmar"), scale * at("dorsal")]
    : prepareHumanMeasuredSpan(
        knots.map((
          k: IAutoMovieHumanDigitSpan.IKnot,
          index: number,
        ): [number, IAutoMovieHumanDigitSpan.IKnot] => [index, k]),
        [input.root, scale * knots[0].palmar, scale * knots[0].dorsal],
      )(i + u);
  const side: number = (w * w) / (palmar * dorsal);
  if (!(w > 0 && palmar > 0 && dorsal > 0 && side > 0 && Number.isFinite(side)))
    throw new Error("Digit interpolation must produce a positive finite section");

  return {
    width: w,
    palmar,
    dorsal,
    side,
    palmarApex: input.apex,
    dorsalApex: input.apex,
  };
}
