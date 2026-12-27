import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";

import { trackPiece } from "../path-timing/trackPiece";
import type { IWayPart } from "./IWayPart";

/** The components of a stretch of a curve at a parameter, those of its nearest end outside of it. */
export function readPart(
  { times, coefficients }: IWayPart,
  width: number,
  at: number,
): readonly number[] {
  const piece: number = trackPiece(times, at);
  const seconds: number = Math.max(
    0,
    Math.min(at, times.at(-1)!) - times[piece]!,
  );
  const cubics: Float64Array = Float64Array.from(
    coefficients.slice(4 * width * piece, 4 * width * (piece + 1)),
  );
  return Array.from({ length: width }, (_, c) =>
    AutoMovieGeometryCubicPieceOperations.cubicValue(cubics, 4 * c, seconds),
  );
}
