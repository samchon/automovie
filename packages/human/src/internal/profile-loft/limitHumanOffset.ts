import { AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanSkinPoint } from "./IHumanSkinPoint";

/**
 * Depth to which a skin may be offset inwards at a point. Where the ways into it
 * converge, two neighbours meet at `d² / (d · (n − m))`, with `d` from one to
 * the other and their ways out `n` and `m`. Deeper, the offset skin runs
 * through itself.
 *
 * @param depth Depth without that limit, not negative.
 * @param beside Neighbours on the same skin. They go in along their own ways.
 */
export function limitHumanOffset(
  { at, out }: IHumanSkinPoint,
  beside: readonly IHumanSkinPoint[],
  depth: number,
): number {
  return beside.reduce((least, other) => {
    const way: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.sub(at, other.at);
    const closes: number = AutoMovieGeometrySolidVector.dot(way, AutoMovieGeometrySolidVector.sub(out, other.out));
    return closes > 0
      ? Math.min(least, CLOSE * AutoMovieGeometrySolidVector.dot(way, way) / closes)
      : least;
  }, depth);
}

/** Share of the depth at which two neighbours would meet. */
const CLOSE: number = 0.9;
