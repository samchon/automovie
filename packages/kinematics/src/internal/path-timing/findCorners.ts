import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type { IAutoMovieStagedCurve } from "@automovie/interface";

import type { AutoMovieKinematicsPathTiming } from "../../services/AutoMovieKinematicsPathTiming";
import { PLACE_ROUNDING } from "./PLACE_ROUNDING";

/**
 * The parameters at which a curve has a corner and the way does not rest, in rising order.
 *
 * @param angle Greatest turn at one place that is no corner, radians. A slope may jump by this
 *   share of the greatest one.
 */
export function findCorners(
  along: readonly AutoMovieKinematicsPathTiming.ITrack[],
  rests: readonly AutoMovieKinematicsPathTiming.IRest[],
  angle: number,
): readonly number[] {
  const corners: number[] = [];
  for (const { curve } of along) {
    const { width, times, coefficients }: IAutoMovieStagedCurve = curve;
    if (times.length < 3) continue;
    let restCursor: number = 0;
    let greatest: number | undefined;
    for (let piece: number = 1; piece < times.length - 1; ++piece) {
      const knot: number = times[piece]!;
      while (
        restCursor < rests.length &&
        rests[restCursor]!.at < knot - PLACE_ROUNDING
      )
        ++restCursor;
      if (
        restCursor < rests.length &&
        Math.abs(rests[restCursor]!.at - knot) <= PLACE_ROUNDING
      )
        continue;
      const length: number = knot - times[piece - 1]!;
      let maxJump: number = 0;
      for (let c: number = 0; c < width; ++c) {
        const before: number = 4 * (width * (piece - 1) + c);
        const slope: number = AutoMovieGeometryCubicPieceOperations.cubicRate(coefficients, before, length);
        const jump: number = Math.abs(coefficients[before + 4 * width + 1]! - slope);
        if (jump > maxJump) maxJump = jump;
      }
      if (maxJump === 0) continue;
      if (greatest === undefined) {
        // A cubic can have zero slope at both ends and its greatest slope in between.
        let peak: number = 0;
        for (let span: number = 0; span < times.length - 1; ++span) {
          const spanLength: number = times[span + 1]! - times[span]!;
          for (let c: number = 0; c < width; ++c) {
            const range = AutoMovieGeometryCubicPieceOperations.cubicRange(
              coefficients,
              4 * (width * span + c),
              0,
              spanLength,
              1,
            );
            peak = Math.max(peak, Math.abs(range.least), Math.abs(range.greatest));
          }
        }
        greatest = peak;
      }
      if (maxJump > angle * greatest) corners.push(knot);
    }
  }
  corners.sort((a: number, b: number): number => a - b);
  // Two curves may have one corner.
  return corners.filter(
    (corner: number, at: number): boolean => at === 0 || corner - corners[at - 1] > PLACE_ROUNDING,
  );
}
