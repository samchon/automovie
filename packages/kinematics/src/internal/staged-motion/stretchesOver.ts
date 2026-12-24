import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";

import type { ICurveStretch } from "../least-work/ICurveStretch";
import type { ICurveTrack } from "./ICurveTrack";
import { locatePiece } from "./locatePiece";

/**
 * The one cubic of each component on every part of a track between two seconds. Two equal
 * seconds have the one that begins there, or the last one at the end of the track.
 */
export function stretchesOver(
  { width, knots, stretches }: ICurveTrack,
  from: number,
  to: number,
): readonly ICurveStretch[] {
  if (!stretches.length) return [];
  const first: number = locatePiece(knots, stretches.length, from, "right");
  const last: number = Math.max(
    first,
    locatePiece(knots, stretches.length, to, "left"),
  );
  return stretches.slice(first, last + 1).map((stretch, index) => {
    const knot: number = knots[first + index]!;
    const begin: number = Math.max(from, knot);
    const end: number = Math.min(to, knots[first + index + 1]!);
    if (begin === knot)
      return { coefficients: stretch.coefficients, seconds: end - begin };
    const coefficients: Float64Array = new Float64Array(4 * width);
    for (let offset: number = 0; offset < coefficients.length; offset += 4)
      AutoMovieGeometryCubicPieceOperations.restartCubicPiece(coefficients, offset, stretch.coefficients, offset, begin - knot);
    return { coefficients, seconds: end - begin };
  });
}
