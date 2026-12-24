import type { IAutoMovieAngleRange as Range } from "@automovie/interface";

/**
 * Turn two joints of a chain on by an angle, the first by its share of it.
 *
 * What one joint cannot take within its range goes to the other, so the angle is
 * lost only where neither has room. The first joint's feasible interval is its
 * own travel intersected with what the second joint can leave it. See 2765abcd37
 * trunk-pose/prepareHumanTrunkPoseTwist.ts and prepareHumanTrunkPoseDistribute.ts.
 */
export function splitAngle(props: splitAngle.IProps): splitAngle.ISplit {
  const { from, delta, share, ranges: [one, two] } = props;
  const wanted: number = from[0] + from[1] + delta;
  const total: number = Math.min(
    one.max + two.max,
    Math.max(one.min + two.min, wanted),
  );
  const first: number = Math.max(
    one.min,
    total - two.max,
    Math.min(one.max, total - two.min, from[0] + share * delta),
  );
  return { angles: [first, total - first], rest: wanted - total };
}

export namespace splitAngle {
  export interface IProps {
    /** The angles both joints have already. */
    readonly from: readonly [number, number];

    /** The angle to add. */
    readonly delta: number;

    /** The first joint's share of it, from 0 to 1. */
    readonly share: number;

    /** The ranges of both joints. */
    readonly ranges: readonly [Range, Range];
  }

  export interface ISplit {
    /** The angles both joints get. */
    readonly angles: readonly [number, number];

    /** What of the angle neither joint can take; 0 when they take it all. */
    readonly rest: number;
  }
}
