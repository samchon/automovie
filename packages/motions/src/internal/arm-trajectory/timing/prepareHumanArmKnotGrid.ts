import { AutoMovieCoreKeyframeSearch } from "@automovie/core";

import { readHumanQuinticPositions } from "../../posture-curves/quintic/readHumanQuinticPositions";
import { humanArmKnotSegment } from "./humanArmKnotSegment";

/**
 * Locate the optimizer's fixed grid on one knot clock.
 *
 * Exact knots and held endpoints need only a copy. Group interior requests
 * by segment so each new iterate constructs only the polynomials it uses.
 * Store the destination index to preserve shuffled and repeated requests.
 */
export function prepareHumanArmKnotGrid(
  knots: readonly number[],
  grid: readonly number[],
): (
  x: readonly (readonly number[])[],
  velocities: readonly (readonly number[])[],
  accelerations: readonly (readonly number[])[],
) => number[][] {
  interface IInterval {
    knot: number;
    seconds: number;
    indices: number[];
    shares: number[];
  }
  const count: number = grid.length;
  const last: number = knots.length - 1;
  const segmentAt: (t: number) => number = AutoMovieCoreKeyframeSearch.prepareSegment(
    knots.length,
    (k: number): number => knots[k]!,
    "next",
  );
  const direct: number[] = [];
  const byKnot: (IInterval | undefined)[] = [];
  const intervals: IInterval[] = [];
  for (let i: number = 0; i < count; ++i) {
    const t: number = grid[i]!;
    const k: number = t <= knots[0]!
      ? 0
      : t >= knots[last]!
        ? last
        : segmentAt(t);
    if (k === last || t <= knots[k]!) {
      direct.push(i, k);
      continue;
    }
    let interval: IInterval | undefined = byKnot[k];
    if (interval === undefined) {
      interval =
        { knot: k, seconds: knots[k + 1]! - knots[k]!, indices: [], shares: [] };
      byKnot[k] = interval;
      intervals.push(interval);
    }
    interval.indices.push(i);
    interval.shares.push(
      Math.min(1, Math.max(0, (t - knots[k]!) / interval.seconds)),
    );
  }
  return (
    x: readonly (readonly number[])[],
    velocities: readonly (readonly number[])[],
    accelerations: readonly (readonly number[])[],
  ): number[][] => {
    const rows: number[][] = new Array<number[]>(count);
    for (let i: number = 0; i < direct.length; i += 2)
      rows[direct[i]!] = [...x[direct[i + 1]!]!];
    for (const { knot, seconds, indices, shares } of intervals) {
      const segment: ReturnType<typeof humanArmKnotSegment> =
        humanArmKnotSegment(x, velocities, accelerations, knot, seconds);
      for (let i: number = 0; i < indices.length; ++i)
        rows[indices[i]!] =
          readHumanQuinticPositions(segment.coefficients, shares[i]!);
    }
    return rows;
  };
}
