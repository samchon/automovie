import type { IAutoMovieVector2 } from "@automovie/interface";

import { planarRounding } from "../planar-area/planarRounding";
import { placeInRing } from "../planar-outline/placeInRing";
import { segmentsMeet } from "../planar-outline/segmentsMeet";

/**
 * Does one candidate bridge stay inside the region and meet nothing?
 */
export function bridgeIsClear(
  points: readonly IAutoMovieVector2[],
  shapes: ReadonlyArray<readonly IAutoMovieVector2[]>,
  ring: readonly number[],
  loops: ReadonlyArray<readonly number[]>,
  pending: ReadonlySet<number>,
  hole: number,
  at: number,
  from: number,
): boolean {
  const start: IAutoMovieVector2 = points[ring[at]!]!;
  const end: IAutoMovieVector2 = points[loops[hole]![from]!]!;
  const size: number = ring.length;
  const rounding: number = planarRounding(points, "x", "y");
  for (let edge: number = 0; edge < size; ++edge)
    if (
      edge !== at &&
      edge !== (at + size - 1) % size &&
      segmentsMeet(
        start,
        end,
        points[ring[edge]!]!,
        points[ring[(edge + 1) % size]!]!,
        rounding,
      ) !== null
    )
      return false;
  for (const other of pending) {
    const loop: readonly number[] = loops[other]!;
    for (let edge: number = 0; edge < loop.length; ++edge)
      if (
        (other !== hole ||
          (edge !== from && edge !== (from + loop.length - 1) % loop.length)) &&
        segmentsMeet(
          start,
          end,
          points[loop[edge]!]!,
          points[loop[(edge + 1) % loop.length]!]!,
          rounding,
        ) !== null
      )
        return false;
  }
  const middle: IAutoMovieVector2 = {
    x: (start.x + end.x) / 2,
    y: (start.y + end.y) / 2,
  };
  return (
    placeInRing(middle, shapes[0]!) > 0 &&
    shapes.every(
      (shape: readonly IAutoMovieVector2[], index: number): boolean =>
        index === 0 || placeInRing(middle, shape) < 0,
    )
  );
}
