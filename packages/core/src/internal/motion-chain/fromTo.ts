import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieCoreQuaternion } from "../../math/algebra/AutoMovieCoreQuaternion";
import { AutoMovieCoreVector3 } from "../../math/algebra/AutoMovieCoreVector3";
import { ALIGNED } from "./ALIGNED";
import { IDENTITY } from "./IDENTITY";

/**
 * The least rotation carrying one direction onto another; a half turn about a
 * fixed perpendicular, the world axis least along it, when they point straight
 * apart, so the choice never depends on rounding.
 */
export function fromTo(
  from: IAutoMovieVector3,
  to: IAutoMovieVector3,
): IAutoMovieQuaternion {
  const a: IAutoMovieVector3 = AutoMovieCoreVector3.normalize(from);
  const b: IAutoMovieVector3 = AutoMovieCoreVector3.normalize(to);
  const cross: IAutoMovieVector3 = AutoMovieCoreVector3.cross(a, b);
  const sine: number = AutoMovieCoreVector3.length(cross);
  const cosine: number = AutoMovieCoreVector3.dot(a, b);
  if (sine <= ALIGNED && cosine > 0) return IDENTITY;
  if (sine <= ALIGNED) {
    const least: IAutoMovieVector3 =
      Math.abs(a.x) <= Math.abs(a.y) && Math.abs(a.x) <= Math.abs(a.z)
        ? { x: 1, y: 0, z: 0 }
        : Math.abs(a.y) <= Math.abs(a.z)
          ? { x: 0, y: 1, z: 0 }
          : { x: 0, y: 0, z: 1 };
    return AutoMovieCoreQuaternion.prepareAxisAngle(
      AutoMovieCoreVector3.normalize(AutoMovieCoreVector3.cross(a, least)),
    )(180);
  }
  // atan2 keeps a small angle's digits, which acos near 1 loses.
  return AutoMovieCoreQuaternion.prepareAxisAngle(
    AutoMovieCoreVector3.scale(cross, 1 / sine),
  )((Math.atan2(sine, cosine) * 180) / Math.PI);
}
