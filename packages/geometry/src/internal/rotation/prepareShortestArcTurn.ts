import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { atan2Binary64 } from "../binary64/binary64Operations";
import { cross } from "../vectors/vector3/cross";
import { dot } from "../vectors/vector3/dot";
import { length } from "../vectors/vector3/length";
import { identity } from "./quaternion/identity";
import { prepareAxisAngle } from "./quaternion/prepareAxisAngle";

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
    prepareAxisAngle(
      Math.abs(from.x) < 0.9
        ? cross(from, { x: 1, y: 0, z: 0 })
        : cross(from, { x: 0, y: 1, z: 0 }),
    );
  return (to: IAutoMovieVector3): IAutoMovieQuaternion => {
    const normal: IAutoMovieVector3 = cross(from, to);
    const sin: number = length(normal);
    const cos: number = dot(from, to);
    if (sin === 0) return cos >= 0 ? identity() : turnAbout(180);
    return prepareAxisAngle(normal)((atan2Binary64(sin, cos) * 180) / Math.PI);
  };
}
