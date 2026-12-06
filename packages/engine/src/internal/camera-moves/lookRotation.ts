import { IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";

import { UP } from "../vectors/vector3/UP";
import { BACK } from "./BACK";
import {
  identity,
  normalize as normalizeQuaternion,
} from "../rotation/quaternion";
import { cross, length, normalize, scale } from "../vectors/vector3";

export function lookRotation(
  direction: IAutoMovieVector3,
): IAutoMovieQuaternion {
  const z: IAutoMovieVector3 = scale(
    normalize(direction),
    -1,
  );
  if (z.x === 0 && z.y === 0 && z.z === 0)
    return identity();
  let x: IAutoMovieVector3 = cross(UP, z);
  if (length(x) < 1e-6)
    x = cross(BACK, z);
  x = normalize(x);
  const y: IAutoMovieVector3 = cross(z, x);
  // Not `readBasisQuaternion`: this copy has no X-dominant branch. An aim
  // parallel to up reaches trace 0 with X dominant, where the shared kernel
  // would take another Shepperd branch and round differently, changing baked
  // camera rotations.
  const trace: number = x.x + y.y + z.z;
  if (trace > 0) {
    const s: number = Math.sqrt(trace + 1) * 2;
    return normalizeQuaternion({
      w: s / 4,
      x: (y.z - z.y) / s,
      y: (z.x - x.z) / s,
      z: (x.y - y.x) / s,
    });
  }
  if (y.y > z.z) {
    const s: number = Math.sqrt(1 + y.y - x.x - z.z) * 2;
    return normalizeQuaternion({
      w: (z.x - x.z) / s,
      x: (y.x + x.y) / s,
      y: s / 4,
      z: (z.y + y.z) / s,
    });
  }
  const s: number = Math.sqrt(1 + z.z - x.x - y.y) * 2;
  return normalizeQuaternion({
    w: (x.y - y.x) / s,
    x: (z.x + x.z) / s,
    y: (z.y + y.z) / s,
    z: s / 4,
  });
}
