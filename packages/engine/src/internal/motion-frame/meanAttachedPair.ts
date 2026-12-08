import type { IAutoMovieQuaternion } from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";

/** Markley et al. (2007), NASA NTRS 20070017872, Eq. 18. */
export function meanAttachedPair(
  first: IAutoMovieQuaternion,
  a: number,
  second: IAutoMovieQuaternion,
  b: number,
): IAutoMovieQuaternion | undefined {
  const dot = AutoMovieEngineQuaternion.dot;
  // Keep the norms in the diagonal difference, so rounding during frame
  // composition has the same effect as on the singular-value path.
  const difference: number = a * dot(first, first) - b * dot(second, second);
  const cross: number = dot(first, second);
  const gap: number = Math.hypot(difference, 2 * Math.sqrt(a * b) * cross);
  if (gap === 0) return undefined;
  // Use the formula based on the stronger diagonal to avoid cancellation.
  const dominant: IAutoMovieQuaternion = difference >= 0 ? first : second;
  const other: IAutoMovieQuaternion = difference >= 0 ? second : first;
  const dominantScale: number = gap + Math.abs(difference);
  const otherScale: number = 2 * (difference >= 0 ? b : a) * cross;
  return AutoMovieEngineQuaternion.normalize({
    x: dominantScale * dominant.x + otherScale * other.x,
    y: dominantScale * dominant.y + otherScale * other.y,
    z: dominantScale * dominant.z + otherScale * other.z,
    w: dominantScale * dominant.w + otherScale * other.w,
  });
}
