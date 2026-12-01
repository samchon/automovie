import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../AutoMovieEngineVector3";

/*
 * Exact normalized-direction core, shared by ordinary and fixed-source turns.
 * Both inputs must already be unit vectors; zero cross product returns the
 * identity for same-direction inputs and a perpendicular half-turn otherwise.
 */
export function shortestArcTurn(
  from: IAutoMovieVector3,
  to: IAutoMovieVector3,
): IAutoMovieQuaternion {
  const cross: IAutoMovieVector3 = AutoMovieEngineVector3.cross(from, to);
  const sin: number = AutoMovieEngineVector3.length(cross);
  const cos: number = AutoMovieEngineVector3.dot(from, to);
  if (sin === 0) {
    if (cos >= 0) return AutoMovieEngineQuaternion.identity();
    const perp: IAutoMovieVector3 =
      Math.abs(from.x) < 0.9
        ? AutoMovieEngineVector3.cross(from, { x: 1, y: 0, z: 0 })
        : AutoMovieEngineVector3.cross(from, { x: 0, y: 1, z: 0 });
    return AutoMovieEngineQuaternion.fromAxisAngle(perp, 180);
  }
  return AutoMovieEngineQuaternion.fromAxisAngle(
    cross,
    (Math.atan2(sin, cos) * 180) / Math.PI,
  );
}
