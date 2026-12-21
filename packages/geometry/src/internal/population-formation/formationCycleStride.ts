import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * Estimate ground metres per baked cycle from the lowest part's trajectory.
 *
 * The lowest sampled part is used as a possible ground-contact proxy. Half its
 * closed horizontal path approximates a reciprocating sweep, and samples in its
 * lower half-height range approximate the contact fraction. Dividing that sweep
 * by the fraction estimates stride for this simple gait model.
 *
 * Arbitrary paths can circle, touch elsewhere or remain at low height without
 * contact; those cases need not satisfy the proxy. This is not a physical
 * no-slip/contact solver or an exact ground distance inferred from any figure.
 *
 * A track that never moves horizontally returns zero, and a figure with no
 * parts returns zero: nothing is carried anywhere, and the caller plays such a
 * cycle on its own declared period.
 */
export function formationCycleStride(
  tracks: ReadonlyArray<readonly IAutoMovieVector3[]>,
): number {
  let planted: readonly IAutoMovieVector3[] | null = null;
  let lowest: number = Number.POSITIVE_INFINITY;
  for (const track of tracks) {
    let bottom = Infinity;
    for (const point of track) bottom = Math.min(bottom, point.y);
    if (bottom >= lowest) continue;
    lowest = bottom;
    planted = track;
  }
  if (planted === null) return 0;
  let path = 0;
  let highest = lowest;
  for (const [index, point] of planted.entries()) {
    const next = planted[(index + 1) % planted.length]!;
    path += Math.hypot(next.x - point.x, next.z - point.z);
    highest = Math.max(highest, point.y);
  }
  if (path === 0) return 0;
  const middle = (lowest + highest) / 2;
  let count = 0;
  for (const point of planted) if (point.y <= middle) ++count;
  return path / 2 / (count / planted.length);
}
