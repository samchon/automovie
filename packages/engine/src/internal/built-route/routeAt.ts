import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * The route point at an arc-length fraction, the authored ends exactly.
 */
export function routeAt(
  route: readonly IAutoMovieVector3[],
  lengths: readonly number[],
  at: number,
): IAutoMovieVector3 {
  if (at <= 0) return route[0]!;
  if (at >= 1) return route[route.length - 1]!;
  const target: number = at * lengths[lengths.length - 1]!;
  let index: number = 0;
  while (index + 2 < lengths.length && lengths[index + 1]! < target) ++index;
  const from: IAutoMovieVector3 = route[index]!;
  const to: IAutoMovieVector3 = route[index + 1]!;
  const span: number = lengths[index + 1]! - lengths[index]!;
  const t: number = span === 0 ? 0 : (target - lengths[index]!) / span;
  return {
    x: from.x + (to.x - from.x) * t,
    y: from.y + (to.y - from.y) * t,
    z: from.z + (to.z - from.z) * t,
  };
}
