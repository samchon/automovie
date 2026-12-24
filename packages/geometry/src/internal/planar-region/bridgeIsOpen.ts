import type { IAutoMovieVector2 } from "@automovie/interface";

import { segmentsMeet } from "../planar-outline/segmentsMeet";
import { cornerFaces } from "./cornerFaces";

/**
 * Whether a bridge leaves its ring corner into the region and meets no edge but
 * those at its own two ends, by exact signs. Of the places of a corner that
 * stands in the ring more than once, it belongs to the one whose part it enters.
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
  if (!cornerFaces(points, ring, at, end)) return false;
  return [ring, ...[...pending].map((other: number): readonly number[] => loops[other]!)].every(
    (loop: readonly number[]): boolean =>
      loop.every((one: number, edge: number): boolean => {
        const two: number = loop[(edge + 1) % loop.length]!;
        if (one === first || two === first || one === last || two === last)
          return true;
        return segmentsMeet(start, end, points[one]!, points[two]!) === null;
      }),
  );
}
