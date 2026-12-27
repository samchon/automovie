import {
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";

import type { ITurn } from "./ITurn";
import type { IWindup } from "./IWindup";

/**
 * Add what winds the turning of a flight up and lets it run out to how a root is turned at a second.
 *
 * Each turns about one axis by the quintic that is at rest where it was at its far end and has the lacking speed
 * at the edge, with no acceleration at either. So it goes back at first, at most by 16/81 of what that speed does in its
 * time, and leaves the attitude at both ends.
 */
export function windRoot(
  windups: readonly IWindup[],
  second: number,
  turn: ITurn,
): ITurn {
  let { rotation, angular } = turn;
  for (const { edge, sign, length, lack } of windups) {
    const u: number = 1 - (sign * (second - edge)) / length;
    if (u <= 0 || u > 1) continue;
    const u2: number = u * u;
    const way: number = -sign * length * u2 * u * (-4 + 7 * u - 3 * u2);
    const speed: number = u2 * (-12 + 28 * u - 15 * u2);
    const by = AutoMovieGeometryQuaternion.fromAxisAngleVector(
      AutoMovieGeometryVector3.scale(lack, AutoMovieGeometryMath.radians(way)),
    );
    rotation = AutoMovieGeometryQuaternion.multiply(by, rotation);
    angular =
      AutoMovieGeometryVector3.addScaled(AutoMovieGeometryQuaternion.rotateVector(by, angular), lack, speed);
  }
  return { rotation, angular };
}
