import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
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
  const a: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(from);
  const b: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(to);
  const cross: IAutoMovieVector3 = AutoMovieEngineVector3.cross(a, b);
  const sine: number = AutoMovieEngineVector3.length(cross);
  const cosine: number = AutoMovieEngineVector3.dot(a, b);
  if (sine <= ALIGNED && cosine > 0) return IDENTITY;
  if (sine <= ALIGNED) {
    const least: IAutoMovieVector3 =
      Math.abs(a.x) <= Math.abs(a.y) && Math.abs(a.x) <= Math.abs(a.z)
        ? { x: 1, y: 0, z: 0 }
        : Math.abs(a.y) <= Math.abs(a.z)
          ? { x: 0, y: 1, z: 0 }
          : { x: 0, y: 0, z: 1 };
    return AutoMovieEngineQuaternion.prepareAxisAngle(
      AutoMovieEngineVector3.normalize(AutoMovieEngineVector3.cross(a, least)),
    )(180);
  }
  // atan2 keeps a small angle's digits, which acos near 1 loses.
  return AutoMovieEngineQuaternion.prepareAxisAngle(
    AutoMovieEngineVector3.scale(cross, 1 / sine),
  )((Math.atan2(sine, cosine) * 180) / Math.PI);
}
