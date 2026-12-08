import type {
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { rotateVector } from "../rotation/quaternion";
import { add } from "../vectors/vector3";

/*
 * Apply a full TRS transform to a local point.
 */
export function applyTransform(
  t: IAutoMovieTransform,
  p: IAutoMovieVector3,
): IAutoMovieVector3 {
  return add(
    t.translation,
    rotateVector(t.rotation, {
      x: p.x * t.scale.x,
      y: p.y * t.scale.y,
      z: p.z * t.scale.z,
    }),
  );
}
