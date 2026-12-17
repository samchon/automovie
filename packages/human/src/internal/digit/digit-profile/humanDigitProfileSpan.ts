import type {
  IAutoMovieHumanDigitProfile,
  IAutoMovieHumanDigitSection,
  IAutoMovieHumanDigitSpan,
} from "@automovie/interface";

import { HUMAN_DIGIT_SPAN_KNOTS } from "../digit-span/HUMAN_DIGIT_SPAN_KNOTS";
import { humanDigitSpanShape } from "../digit-span/humanDigitSpanShape";
import { prepareHumanMeasuredSpan } from "../digit-span/prepareHumanMeasuredSpan";
import { validateHumanDigitSpanKnots } from "../digit-span/validateHumanDigitSpanKnots";

/**
 * A finger's base section from the span law, scaled to its root section.
 *
 * @param root The finger's own half width and half depth at its root, mm.
 * @param stations Arc lengths of the root, PIP, DIP and the cap's start, mm.
 * @param knots Measurements for this ray at those four stations.
 */
export function humanDigitProfileSpan(
  root: IAutoMovieHumanDigitProfile.SpanRoot,
  stations: IAutoMovieHumanDigitProfile.SpanStations,
  knots?: IAutoMovieHumanDigitSpan.Knots,
): IAutoMovieHumanDigitProfile.SpanResult {
  if (knots !== undefined) {
    validateHumanDigitSpanKnots(knots);
    const total: number = knots[0].palmar + knots[0].dorsal;
    return prepareHumanMeasuredSpan(
      stations.map((
        s: number,
        i: number,
      ): [number, IAutoMovieHumanDigitSpan.IKnot] =>
        [s, knots[i]!]),
      [root[0], 2 * root[1] * (knots[0].palmar / total), 2 * root[1] * (knots[0].dorsal / total)],
    );
  }
  const first: IAutoMovieHumanDigitSpan.IKnot = HUMAN_DIGIT_SPAN_KNOTS[0];

  // The span law's shares are of the root half width; its depths keep the
  // root's own depth, so the hand's through scale still reaches the finger.
  const depth: number =
    (2 * root[1] * first.width) / (root[0] * (first.palmar + first.dorsal));

  return (s: number): [number, number, number] => {
    const [r, pip, dip, cap] = stations;
    const phalanx: IAutoMovieHumanDigitSpan.Phalanx =
      s < pip ? "proximal" : s < dip ? "middle" : "distal";
    const sigma: number =
      phalanx === "proximal"
        ? (s - r) / (pip - r)
        : phalanx === "middle"
          ? (s - pip) / (dip - pip)
          : (s - dip) / Math.max(1e-6, cap - dip);
    const shape: IAutoMovieHumanDigitSection.IShape =
      humanDigitSpanShape({ root: root[0], apex: 1 }, phalanx, sigma);

    return [shape.width, shape.palmar * depth, shape.dorsal * depth];
  };
}
