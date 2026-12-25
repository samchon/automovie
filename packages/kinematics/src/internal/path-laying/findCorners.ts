import {
  AutoMovieGeometryMath,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieStagedCurve,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { ICornerTurn } from "./ICornerTurn";
import type { IFollower } from "./IFollower";
import { headOn } from "./headOn";
import { listStands } from "./listStands";

/**
 * Find where a frame would have to turn at once to go on along its way.
 *
 * A stand between both directions leaves time for the turn, so it is none.
 *
 * @reference [M. P. do Carmo, Differential Geometry of Curves and Surfaces (Prentice-Hall, 1976), Ch. 1]: exterior turning angle between left and right unit tangents at a piecewise-smooth corner.
 */
export function findCorners(
  way: IAutoMovieStagedCurve,
  backward: IFollower["backward"],
  tolerance: number,
): readonly ICornerTurn[] {
  const V = AutoMovieGeometryVector3;
  const stands: readonly boolean[] = listStands(way);
  const corners: ICornerTurn[] = [];
  for (let piece: number = 1; piece < stands.length; ++piece) {
    if (stands[piece - 1] || stands[piece]) continue;
    const at: number = way.times[piece]!;
    const [came, goes]: readonly [IAutoMovieVector3, IAutoMovieVector3] = [
      headOn(way, piece - 1, at - way.times[piece - 1]!, "left", backward).ahead,
      headOn(way, piece, 0, "right", backward).ahead,
    ];
    const angle: number = AutoMovieGeometryMath.degrees(
      AutoMovieGeometryMath.atan2(
        V.length(V.cross(came, goes)),
        V.dot(came, goes),
      ),
    );
    if (angle > Math.max(tolerance, ROUNDING)) corners.push({ at, angle });
  }
  return corners;
}

/** Rounding of an angle that is read from the direction of a way, degrees. */
const ROUNDING = 1e-4;
