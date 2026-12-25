import {
  AutoMovieGeometryCubicPieceOperations,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryRotationVectorOperations,
} from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieStagedLoose,
} from "@automovie/interface";

import { locateLooseStep } from "./locateLooseStep";
import { writeLoosePiece } from "./writeLoosePiece";

/**
 * Place the points of a stored block in the world at one second. Between two steps each
 * follows the cubic through both places and both speeds.
 *
 * In the axes of a link that moves with `v` and turns with `w`, a point with the arm `r`
 * and the own speed `u` has the speed `v + w x r + u`.
 *
 * @param frames The frames of the links of the body, for a block in the axes of a link.
 * @param velocities The velocities of these links, or `null` when no speed is asked for.
 */
export function placeLoose(
  block: IAutoMovieStagedLoose,
  second: number,
  side: AutoMovieCompilerSide,
  frames: Float64Array,
  velocities: Float64Array | null,
): { readonly places: Float32Array; readonly speeds: Float32Array | null } {
  const { interval, step, points, link } = block;
  const at: number = locateLooseStep(block, second, side);
  const seconds: number = second - (interval.start + at * step);
  const pieces: Float64Array = new Float64Array(12);
  const place: Float64Array = new Float64Array(3);
  const speed: Float64Array = new Float64Array(3);
  const places: Float32Array = new Float32Array(3 * points);
  const speeds: Float32Array | null = velocities &&
    new Float32Array(3 * points);
  for (let point: number = 0; point < points; ++point) {
    writeLoosePiece(block, at, point, pieces);
    for (let axis: number = 0; axis < 3; ++axis) {
      place[axis] =
        AutoMovieGeometryCubicPieceOperations.cubicValue(pieces, 4 * axis, seconds);
      if (speeds)
        speed[axis] =
          AutoMovieGeometryCubicPieceOperations.cubicRate(pieces, 4 * axis, seconds);
    }
    if (link >= 0) {
      AutoMovieGeometryRotationVectorOperations.turnVector(
        frames,
        7 * link + 3,
        place[0]!,
        place[1]!,
        place[2]!,
        place,
        0,
      );
      if (velocities) {
        AutoMovieGeometryRotationVectorOperations.turnVector(
          frames,
          7 * link + 3,
          speed[0]!,
          speed[1]!,
          speed[2]!,
          speed,
          0,
        );
        carry(velocities, 6 * link, place, speed);
      }
      for (let axis: number = 0; axis < 3; ++axis)
        place[axis] = place[axis]! + frames[7 * link +
        axis]!;
    }
    places.set(place, 3 * point);
    speeds?.set(speed, 3 * point);
  }
  return { places, speeds };
}

/** Add what a link that moves and turns gives to a point on the given arm. */
function carry(
  velocities: Float64Array,
  first: number,
  arm: Float64Array,
  speed: Float64Array,
): void {
  for (let axis: number = 0; axis < 3; ++axis) {
    const [next, last] = [(axis + 1) % 3, (axis + 2) % 3];
    const swept: number = velocities[first +
      3 +
      next]! * arm[last]! -
      velocities[first +
      3 +
      last]! * arm[next]!;
    speed[axis] =
      speed[axis]! + velocities[first +
      axis]! + AutoMovieGeometryQuaternion.DEG2RAD * swept;
  }
}
