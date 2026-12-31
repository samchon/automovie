import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedStaging,
} from "@automovie/interface";

import { findPieces } from "../pose-joining/findPieces";
import { findBodyPieces } from "./findBodyPieces";

/**
 * Read the value of each coordinate of a body at one second of an interval.
 *
 * At the end of the interval the curves are read from the left. A body without curves there has
 * the values with which it begins, or those of rest.
 */
export function readBodyValues(
  { bodies }: Pick<IAutoMovieResolvedStaging, "bodies">,
  pieces: readonly IAutoMovieResolvedPieces[],
  body: number,
  interval: IAutoMovieMotionInterval,
  second: number,
  side?: AutoMovieCompilerSide,
  lookup?: ReturnType<typeof findPieces.prepare>,
): Float64Array {
  const { rig, start } = bodies[body]!;
  const own: IAutoMovieResolvedPieces | null | undefined = side
    ? lookup ? lookup.at(body, second, side) : findPieces(pieces, body, second, side)
    : findBodyPieces(pieces, body, interval, lookup?.byBody);
  if (!own)
    return start?.values ??
      Float64Array.from(rig.coordinates, ({ rest }) => rest);
  const values: Float64Array = own.still.slice();
  own.coordinates.forEach((curve, coordinate) => {
    if (curve)
      AutoMovieGeometryCubicPieceOperations.readStagedCurve(curve, second, side ?? (second < interval.end ? "right" : "left"), values, null, coordinate);
  });
  return values;
}
