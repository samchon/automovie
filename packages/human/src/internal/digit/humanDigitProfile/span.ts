import type { IAutoMovieHumanDigitProfile, IAutoMovieHumanDigitSection, IAutoMovieHumanDigitSpan } from "@automovie/interface";
import { AutoMovieHumanDigitSpan } from "../../../generation/AutoMovieHumanDigitSpan";

export function span(
  root: IAutoMovieHumanDigitProfile.SpanRoot,
  stations: IAutoMovieHumanDigitProfile.SpanStations,
): IAutoMovieHumanDigitProfile.SpanResult {
  const first: IAutoMovieHumanDigitSpan.IKnot =
    AutoMovieHumanDigitSpan.KNOTS[0]!;

  // The span law's shares are of the root half width; its depths keep the
  // root's own depth, so the hand's through scale still reaches the finger.
  const depth: number =
    (2 * root[1]) / (root[0] * (first.palmar + first.dorsal));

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
      AutoMovieHumanDigitSpan.shape(
        { root: root[0], apex: 1 },
        phalanx,
        sigma,
      );

    return [shape.width, shape.palmar * depth, shape.dorsal * depth];
  };
}
