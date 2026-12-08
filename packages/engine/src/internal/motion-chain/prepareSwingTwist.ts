import type {
  IAutoMovieAngleRange,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import { IDENTITY } from "./IDENTITY";
import { prepareBoxed } from "./prepareBoxed";

/**
 * Prepare an articulation held within a swing reach and a twist interval about a
 * twist axis: split into a swing and a twist (q = swing · twist, Dobrowolski
 * 2015), the twist's angle held within its interval and the swing's within its
 * reach about its own axis, then recomposed.
 */
export function prepareSwingTwist(
  axis: IAutoMovieVector3,
  reach: number,
  interval: IAutoMovieAngleRange,
): (q: IAutoMovieQuaternion) => IAutoMovieQuaternion {
  const unit: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(axis);
  const holdTwist: (angle: number) => number = prepareBoxed(interval);
  const twisted: (degrees: number) => IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.prepareAxisAngle(unit);
  return (q: IAutoMovieQuaternion): IAutoMovieQuaternion => {
    const along: number = q.x * unit.x + q.y * unit.y + q.z * unit.z;
    const norm: number = Math.hypot(along, q.w);
    // A half-turn swing leaves no twist to read; it is held at the reach about
    // the swing's own axis below.
    const twistQ: IAutoMovieQuaternion =
      norm === 0
        ? IDENTITY
        : {
            x: (unit.x * along) / norm,
            y: (unit.y * along) / norm,
            z: (unit.z * along) / norm,
            w: q.w / norm,
          };
    const swingQ: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
      q,
      AutoMovieEngineQuaternion.inverse(twistQ),
    );
    let twist: number =
      norm === 0
        ? 0
        : (2 * Math.atan2(along / norm, q.w / norm) * 180) / Math.PI;
    if (twist > 180) twist -= 360;
    if (twist <= -180) twist += 360;
    const swingW: number = Math.min(1, Math.abs(swingQ.w));
    const swing: number = (2 * Math.acos(swingW) * 180) / Math.PI;
    const heldTwist: number = holdTwist(twist);
    const heldSwing: number = Math.min(reach, swing);
    if (heldTwist === twist && heldSwing === swing) return q;
    const sign: number = swingQ.w < 0 ? -1 : 1;
    const swingAxis: IAutoMovieVector3 =
      swing === 0
        ? unit
        : AutoMovieEngineVector3.normalize({
            x: swingQ.x * sign,
            y: swingQ.y * sign,
            z: swingQ.z * sign,
          });
    return AutoMovieEngineQuaternion.normalize(
      AutoMovieEngineQuaternion.multiply(
        AutoMovieEngineQuaternion.prepareAxisAngle(swingAxis)(heldSwing),
        twisted(heldTwist),
      ),
    );
  };
}
