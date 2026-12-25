import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPieces,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import { cutCurve } from "../curve-writing/cutCurve";
import { cutParted } from "./cutParted";

/** Take the part of a body's curves between two seconds. No value changes. */
export function cutPieces(
  pieces: IAutoMovieResolvedPieces,
  interval: IAutoMovieMotionInterval,
): IAutoMovieResolvedPieces {
  const { start, end } = interval;
  if (start <= pieces.interval.start && pieces.interval.end <= end)
    return pieces;
  const cut = (
    curve: IAutoMovieStagedCurve | null,
  ): IAutoMovieStagedCurve | null => {
    if (curve === null || start === end) return curve;
    return cutCurve(curve, start, end);
  };
  const still: Float64Array = pieces.still.slice();
  pieces.coordinates.forEach((curve, coordinate): void => {
    // Beside a curve this number is its first value, for whoever reads it alone.
    if (curve !== null)
      AutoMovieGeometryCubicPieceOperations.readStagedCurve(curve, start, "right", still, null, coordinate);
  });
  const { parted, ...rest } = pieces;
  return {
    ...rest,
    ...(parted === undefined ? {} : cutParted(parted, interval)),
    interval,
    place: cut(pieces.place),
    attitude: cut(pieces.attitude),
    coordinates: pieces.coordinates.map(cut),
    still,
  };
}
