import { AutoMovieGeometryCubicPieceOperations, AutoMovieGeometryRotationVectorOperations } from "@automovie/geometry";
import type { AutoMovieCompilerSide, IAutoMovieStagedLoose } from "@automovie/interface";

import { locateLooseStep } from "./locateLooseStep";
import { writeLoosePiece } from "./writeLoosePiece";

/**
 * Place the points of a stored block in the world at one second. Between two steps each
 * follows the cubic through both places and both speeds.
 *
 * @param frames The frames of the links of the body, for a block in the axes of a link.
 */
export function placeLoose(block: IAutoMovieStagedLoose, second: number, side: AutoMovieCompilerSide, frames: Float64Array): Float32Array {
  const { interval, step, points, link } = block;
  const at: number = locateLooseStep(block, second, side);
  const seconds: number = second - (interval.start + at * step);
  const pieces: Float64Array = new Float64Array(12);
  const place: Float64Array = new Float64Array(3);
  const out: Float32Array = new Float32Array(3 * points);
  for (let point: number = 0; point < points; ++point) {
    writeLoosePiece(block, at, point, pieces);
    for (let axis: number = 0; axis < 3; ++axis) place[axis] = AutoMovieGeometryCubicPieceOperations.cubicValue(pieces, 4 * axis, seconds);
    if (link >= 0) {
      AutoMovieGeometryRotationVectorOperations.turnVector(frames, 7 * link + 3, place[0]!, place[1]!, place[2]!, place, 0);
      for (let axis: number = 0; axis < 3; ++axis) place[axis] = place[axis]! + frames[7 * link + axis]!;
    }
    out.set(place, 3 * point);
  }
  return out;
}
