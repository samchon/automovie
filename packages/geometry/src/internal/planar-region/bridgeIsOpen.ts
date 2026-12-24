import type { IAutoMovieVector2 } from "@automovie/interface";

import { tupleSegmentsMeet } from "../planar-intersection/tupleSegmentsMeet";
import { exactPlanarSide } from "../planar-outline/exactPlanarSide";

/**
 * Whether a bridge leaves its ring corner into the region and meets no edge but
 * those at its own two ends, by exact signs.
 *
 * A corner that already carries a bridge stands in the ring more than once. Each
 * of its places looks into its own part of the region, so the bridge belongs to
 * the one place whose part it enters.
 */
export function bridgeIsOpen(
  points: readonly IAutoMovieVector2[],
  ring: readonly number[],
  loops: ReadonlyArray<readonly number[]>,
  pending: ReadonlySet<number>,
  hole: number,
  at: number,
  from: number,
): boolean {
  const first: number = ring[at]!;
  const last: number = loops[hole]![from]!;
  const start: IAutoMovieVector2 = points[first]!;
  const end: IAutoMovieVector2 = points[last]!;
  const before: IAutoMovieVector2 = points[ring[(at + ring.length -
    1) %
    ring.length]!]!;
  const after: IAutoMovieVector2 = points[ring[(at + 1) % ring.length]!]!;
  const arriving: boolean = exactPlanarSide(before, start, end) > 0;
  const leaving: boolean = exactPlanarSide(start, after, end) > 0;
  // The region lies left of its ring: left of both edges at a convex corner, of either at another.
  if (
    exactPlanarSide(before, start, after) > 0 ? !(arriving && leaving) : !(arriving || leaving)
  )
    return false;
  return [ring, ...[...pending].map((other: number): readonly number[] => loops[other]!)].every(
    (loop: readonly number[]): boolean =>
      loop.every((one: number, edge: number): boolean => {
        const two: number = loop[(edge + 1) % loop.length]!;
        if (one === first || two === first || one === last || two === last)
          return true;
        const [a, b]: [IAutoMovieVector2, IAutoMovieVector2] = [
          points[one]!,
          points[two]!,
        ];
        return !tupleSegmentsMeet([start.x, start.y], [end.x, end.y], [a.x, a.y], [b.x, b.y]);
      }),
  );
}
