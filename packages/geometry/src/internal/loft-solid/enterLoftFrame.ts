import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { ILoftFrame } from "./ILoftFrame";

/** Read a point in the coordinates of a part that stands at a frame. Without a frame both are the same. */
export function enterLoftFrame(
  frame: ILoftFrame | null, x: number, y: number, z: number,
): AutoMovieVector3Tuple {
  if (!frame) return [x, y, z];
  const { axes: [p, q, r], origin } = frame;
  const [a, b, c] = [x - origin[0], y - origin[1], z - origin[2]];
  return [
    p[0] * a + p[1] * b + p[2] * c,
    q[0] * a + q[1] * b + q[2] * c,
    r[0] * a + r[1] * b + r[2] * c,
  ];
}
