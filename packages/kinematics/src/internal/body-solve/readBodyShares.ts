import { AutoMovieGeometryCurveInterpolationOperations as Curve } from "@automovie/geometry";

import type { IBodyPiece } from "./IBodyPiece";
import type { IBodyShare } from "./IBodyShare";

/** What a time, or the left limit of it, takes of the controls of some pieces. Nothing outside of them. */
export function readBodyShares(pieces: readonly IBodyPiece[], time: number, left: boolean): IBodyShare[] {
  let found: IBodyPiece | null = null;
  for (const piece of pieces)
    if (piece.from <= time && time <= piece.to && (!found || !left)) found = piece;
  if (!found) return [];
  const { knots, first } = found;
  const { first: before, value, rate } = Curve.readSplineWeights(knots, time, left);
  return value.flatMap((share, k) => {
    const own: number = before + k;
    return own < 0 || own >= knots.length - 3 ? [] : [{ control: first + own, value: share, rate: rate[k]! }];
  });
}
