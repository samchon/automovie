import type { AutoMovieVector2Tuple } from "@automovie/interface";

import { edgeCrossesRay } from "./edgeCrossesRay";

/** Whether a point lies in a closed ring of tuples, by the even-odd rule. */
export function pointInTupleRing(
  ring: readonly Readonly<AutoMovieVector2Tuple>[],
  x: number,
  y: number,
): boolean {
  let inside: boolean = false;
  for (let index: number = 0; index < ring.length; ++index) {
    const from: Readonly<AutoMovieVector2Tuple> = ring[index]!;
    const to: Readonly<AutoMovieVector2Tuple> =
      ring[index + 1 < ring.length ? index + 1 : 0]!;
    if (edgeCrossesRay(from[0], from[1], to[0], to[1], x, y)) inside = !inside;
  }
  return inside;
}
