import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { ILoftFrame } from "./ILoftFrame";

/** Turn a direction of a part into the place where it stands. Without a frame it stands as it is drawn. */
export function turnLoftFrame(
  frame: ILoftFrame | null, x: number, y: number, z: number,
): AutoMovieVector3Tuple {
  if (!frame) return [x, y, z];
  const [p, q, r] = frame.axes;
  return [
    p[0] * x + q[0] * y + r[0] * z,
    p[1] * x + q[1] * y + r[1] * z,
    p[2] * x + q[2] * y + r[2] * z,
  ];
}
