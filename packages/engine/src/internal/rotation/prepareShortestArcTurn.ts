import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";

/**
 * Exact normalized-direction core, shared by ordinary and fixed-source turns,
 * prepared for one source direction `from` and read for a direction `to`. Both
 * must already be unit vectors; zero cross product returns the identity for
 * same-direction inputs and a perpendicular half-turn otherwise.
 */
export function prepareShortestArcTurn(
  from: IAutoMovieVector3,
): (to: IAutoMovieVector3) => IAutoMovieQuaternion {
  const turnAbout: (angleDeg: number) => IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.prepareAxisAngle(
      Math.abs(from.x) < 0.9
        ? AutoMovieEngineVector3.cross(from, { x: 1, y: 0, z: 0 })
        : AutoMovieEngineVector3.cross(from, { x: 0, y: 1, z: 0 }),
    );
  return (to: IAutoMovieVector3): IAutoMovieQuaternion => {
    const cross: IAutoMovieVector3 = AutoMovieEngineVector3.cross(from, to);
    const sin: number = AutoMovieEngineVector3.length(cross);
    const cos: number = AutoMovieEngineVector3.dot(from, to);
    if (sin === 0)
      return cos >= 0 ? AutoMovieEngineQuaternion.identity() : turnAbout(180);
    return AutoMovieEngineQuaternion.prepareAxisAngle(cross)(
      (Math.atan2(sin, cos) * 180) / Math.PI,
    );
  };
}
