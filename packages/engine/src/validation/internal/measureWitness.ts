import type { IAutoMovieClosestSegmentPoints } from "@automovie/interface";
import { IAutoMovieVector3 } from "@automovie/interface";
import { along } from "./along";
import { AXES } from "./AXES";
import { blend } from "./blend";
import { blendBounds } from "./blendBounds";
import { down } from "./down";
import type { IFloatInterval } from "./IFloatInterval";
import type { ISweepSample } from "./ISweepSample";
import type { IWitness } from "./IWitness";
import { pointAlong } from "./pointAlong";
import { up } from "./up";

/*
 * Verify a candidate using two genuine axis points and a distance upper bound.
 * Candidate fractions are reconstructed and clamped, so errors in the nearest
 * point search can only weaken this proof, never create a violating point.
 */
export function measureWitness(
  middle: ISweepSample,
  nearest: IAutoMovieClosestSegmentPoints,
  lower: number,
  radius: number,
  weight: number,
): IWitness | null {
  if (lower <= 0) return null;
  const a: number = along(middle.first, nearest.pointA);
  const b: number = along(middle.second, nearest.pointB);
  let squared: number = 0;
  for (const axis of AXES) {
    const x: IFloatInterval = blendBounds(
      middle.first[0].bounds[axis],
      middle.first[1].bounds[axis],
      a,
    );
    const y: IFloatInterval = blendBounds(
      middle.second[0].bounds[axis],
      middle.second[1].bounds[axis],
      b,
    );
    const gap: number = Math.max(up(x.high - y.low), up(y.high - x.low));
    squared = up(squared + up(gap * gap));
  }
  if (squared >= down(lower * lower)) return null;
  const first: IAutoMovieVector3 = pointAlong(middle.first, a);
  const second: IAutoMovieVector3 = pointAlong(middle.second, b);
  return {
    separation:
      Math.hypot(first.x - second.x, first.y - second.y, first.z - second.z) -
      radius,
    point: {
      x: blend(first.x, second.x, weight),
      y: blend(first.y, second.y, weight),
      z: blend(first.z, second.z, weight),
    },
  };
}
