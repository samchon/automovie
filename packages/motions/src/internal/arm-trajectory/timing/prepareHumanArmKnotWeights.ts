import { AutoMovieCoreKeyframeSearch } from "@automovie/core";

import type { IHumanArmTrajectoryKnotWeight } from "./IHumanArmTrajectoryKnotWeight";
import { prepareHumanArmKnotBasis } from "./prepareHumanArmKnotBasis";
import { prepareHumanArmKnotSpan } from "./prepareHumanArmKnotSpan";

/**
 * Prepare the interpolant's weights of knot values at a grid instant.
 *
 * A grid instant's coordinates sum over the two knots of its segment, each
 * knot's position, velocity and acceleration (`IWeight.block` 0, 1 and 2),
 * through the quintic meeting both knots' values (`basis`). A grid instant so
 * reads six knot values and the subproblem on the knots stays banded.
 *
 * @param knots The knots' seconds, ascending.
 * @param scale Time scale shared with the step and range calculations.
 * @returns The reader, at a grid instant's second over the same span, of the
 *   weight of each knot value it reads.
 */
export function prepareHumanArmKnotWeights(
  knots: readonly number[],
  scale: ReturnType<typeof prepareHumanArmKnotSpan> = prepareHumanArmKnotSpan(
    knots,
  ),
): (t: number) => IHumanArmTrajectoryKnotWeight[] {
  const segmentAt: (t: number) => number =
    AutoMovieCoreKeyframeSearch.prepareSegment(
      knots.length,
      (index: number): number => knots[index]!,
      "next",
    );
  const basis: ReturnType<typeof prepareHumanArmKnotBasis> = prepareHumanArmKnotBasis(
    0,
  );
  // Each segment's knots, length and weights' factors. A knot's velocity and
  // acceleration are variables in its own time scale (`prepareSpan`): `span
  // v` and `span² a`, in the positions' units, so the three blocks are of one
  // magnitude in the subproblem.
  const segments: readonly ISegmentWeights[] = knots
    .slice(1)
    .map((end: number, i: number): ISegmentWeights => {
      const start: number = knots[i]!;
      const h: number = end - start;
      const before: number = scale(i);
      const after: number = scale(i + 1);
      return {
        start,
        h,
        velocityBefore: h / before,
        accelerationBefore: (h * h) / (before * before),
        velocityAfter: h / after,
        accelerationAfter: (h * h) / (after * after),
      };
    });
  return (t: number): IHumanArmTrajectoryKnotWeight[] => {
    const i: number = segmentAt(t);
    const segment: ISegmentWeights = segments[i]!;
    const u: number = Math.min(1, Math.max(0, (t - segment.start) / segment.h));
    const [h0, h1, h2, h3, h4, h5]: number[] = basis(u);
    return [
      { knot: i, block: 0, weight: h0! },
      { knot: i, block: 1, weight: segment.velocityBefore * h1! },
      { knot: i, block: 2, weight: segment.accelerationBefore * h2! },
      { knot: i + 1, block: 0, weight: h3! },
      { knot: i + 1, block: 1, weight: segment.velocityAfter * h4! },
      { knot: i + 1, block: 2, weight: segment.accelerationAfter * h5! },
    ].filter((w: IHumanArmTrajectoryKnotWeight): boolean => w.weight !== 0);
  };
}

/**
 * A segment between two knots as its weights read it.
 */
interface ISegmentWeights {
  /**
   * Its first knot's second.
   */
  start: number;

  /**
   * Its length, seconds.
   */
  h: number;

  /**
   * Its first knot's velocity's factor.
   */
  velocityBefore: number;

  /**
   * Its first knot's acceleration's factor.
   */
  accelerationBefore: number;

  /**
   * Its last knot's velocity's factor.
   */
  velocityAfter: number;

  /**
   * Its last knot's acceleration's factor.
   */
  accelerationAfter: number;
}
