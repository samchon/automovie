import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { ILoftFrame } from "./ILoftFrame";
import { turnLoftFrame } from "./turnLoftFrame";

/** Carry a point of a part to the place where it stands. Without a frame it stands as it is drawn. */
export function leaveLoftFrame(
  frame: ILoftFrame | null, x: number, y: number, z: number,
): AutoMovieVector3Tuple {
  if (!frame) return [x, y, z];
  const [a, b, c] = turnLoftFrame(frame, x, y, z);
  return [a + frame.origin[0], b + frame.origin[1], c + frame.origin[2]];
}
