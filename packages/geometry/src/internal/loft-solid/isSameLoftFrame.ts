import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { ILoftFrame } from "./ILoftFrame";
import { leaveLoftFrame } from "./leaveLoftFrame";

/**
 * Whether two frames name one place. A turn is a sum of products of sines and
 * cosines, so its rounding stays far below a billionth of what it carries.
 */
export function isSameLoftFrame(
  one: ILoftFrame | null,
  other: ILoftFrame | null,
): boolean {
  const size: number = 1 + Math.max(...(one?.origin ?? [0]).map(Math.abs));
  const marks: AutoMovieVector3Tuple[] = [
    [0, 0, 0],
    [size, 0, 0],
    [0, size, 0],
    [0, 0, size],
  ];
  return marks.every((at) => {
    const [a, b] = [leaveLoftFrame(one, ...at), leaveLoftFrame(other, ...at)];
    return a.every((v, i) => Math.abs(v - b[i]!) <= 1e-9 * size);
  });
}
