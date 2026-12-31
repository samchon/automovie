import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type { IAutoMovieStagedCurve, IAutoMovieVector3 } from "@automovie/interface";

/**
 * Take an even speed out of a curve of places, so that it keeps its place at one second.
 *
 * Only the piece at that second comes back, since nobody bounds a curve across a knot.
 *
 * @param velocity Metres per second.
 * @returns `null` where the curve repeats or does not reach that second.
 */
export function steadyCurve(
  { coefficients, repeats, times }: IAutoMovieStagedCurve,
  velocity: IAutoMovieVector3,
  second: number,
): IAutoMovieStagedCurve | null {
  if (repeats) return null;
  const { piece, outside } = AutoMovieGeometryCubicPieceOperations.locateCurvePiece(times, second, "right");
  if (outside) return null;
  const start: number = times[piece]!;
  const own: Float64Array = coefficients.slice(12 * piece, 12 * piece + 12);
  for (const [axis, speed] of [velocity.x, velocity.y, velocity.z].entries()) {
    own[4 * axis] = own[4 * axis]! + speed * (second - start);
    own[4 * axis + 1] = own[4 * axis + 1]! - speed;
  }
  return { kind: "place", width: 3, times: Float64Array.of(start, times[piece + 1]!), coefficients: own };
}
