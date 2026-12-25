import type { IAutoMovieResolvedPieces } from "@automovie/interface";

import { standCurve } from "../curve-writing/standCurve";

/**
 * The movement of one body with a root that stands in the world.
 *
 * How its links move against each other is the same, and it can be read before anything tells
 * where the body itself goes.
 */
export function standRoot(
  pieces: readonly IAutoMovieResolvedPieces[],
  body: number,
): readonly IAutoMovieResolvedPieces[] {
  return pieces
    .filter((one) => one.body === body)
    .map((one) => ({ ...one, holder: -1, place: standCurve("place", [0, 0, 0], one.interval), attitude: standCurve("attitude", [0, 0, 0, 1], one.interval) }));
}
