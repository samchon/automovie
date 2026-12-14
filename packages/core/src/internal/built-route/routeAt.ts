import type { IAutoMovieVector3 } from "@automovie/interface";

import { routePointAt } from "../built-connector/routePointAt";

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
  return routePointAt(route, lengths, at * lengths[lengths.length - 1]!);
}
