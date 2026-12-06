import type { IAutoMovieProfilePoint } from "@automovie/interface";

import { AutoMovieEngineGeometry } from "../../geometry/AutoMovieEngineGeometry";

/**
 * Does one candidate bridge stay inside the region and meet nothing?
 */
export function bridgeIsClear(
  points: readonly IAutoMovieProfilePoint[],
  shapes: ReadonlyArray<readonly IAutoMovieProfilePoint[]>,
  ring: readonly number[],
  loops: ReadonlyArray<readonly number[]>,
  pending: ReadonlySet<number>,
  hole: number,
  at: number,
  from: number,
): boolean {
  const start: IAutoMovieProfilePoint = points[ring[at]!]!;
  const end: IAutoMovieProfilePoint = points[loops[hole]![from]!]!;
  const size: number = ring.length;
  for (let edge: number = 0; edge < size; ++edge)
    if (
      edge !== at &&
      edge !== (at + size - 1) % size &&
      AutoMovieEngineGeometry.planarSegmentsMeet(
        start,
        end,
        points[ring[edge]!]!,
        points[ring[(edge + 1) % size]!]!,
      )
    )
      return false;
  for (const other of pending) {
    const loop: readonly number[] = loops[other]!;
    for (let edge: number = 0; edge < loop.length; ++edge)
      if (
        (other !== hole ||
          (edge !== from && edge !== (from + loop.length - 1) % loop.length)) &&
        AutoMovieEngineGeometry.planarSegmentsMeet(
          start,
          end,
          points[loop[edge]!]!,
          points[loop[(edge + 1) % loop.length]!]!,
        )
      )
        return false;
  }
  const middle: IAutoMovieProfilePoint = {
    x: (start.x + end.x) / 2,
    y: (start.y + end.y) / 2,
  };
  return (
    AutoMovieEngineGeometry.pointInPlanarRing(middle, shapes[0]!) &&
    shapes.every(
      (shape: readonly IAutoMovieProfilePoint[], index: number): boolean =>
        index === 0 || AutoMovieEngineGeometry.pointInPlanarRing(middle, shape) === false,
    )
  );
}
