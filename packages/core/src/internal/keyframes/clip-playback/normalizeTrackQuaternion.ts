import type { IAutoMovieQuaternion } from "@automovie/interface";

import { normalize } from "../../rotation/quaternion/normalize";

/** Normalize a track's `[x, y, z, w]` quaternion value. */
export function normalizeTrackQuaternion(q: readonly number[]): number[] {
  const n: IAutoMovieQuaternion = normalize({
    x: q[0]!,
    y: q[1]!,
    z: q[2]!,
    w: q[3]!,
  });
  return [n.x, n.y, n.z, n.w];
}
