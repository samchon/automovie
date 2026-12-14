import { AutoMovieCoreVector3 } from "@automovie/core";
import type {
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IBest } from "./IBest";
import type { ICap } from "./ICap";
import type { ILimb } from "./ILimb";
import type { IMoved } from "./IMoved";
import { SPHERE_ROUNDOFF } from "./SPHERE_ROUNDOFF";
import type { SeedPoint } from "./SeedPoint";
import { directions } from "./directions";

/**
 * A placed knee leaves its hip a sphere of thigh radius. Holding each other
 * endpoint within its chain's length cuts the sphere by a plane:
 *
 * |knee + hipOffset + radius \* direction - end|² ≤ chainLength².
 *
 * The nearest direction is the original, one plane circle, or the intersection
 * of two such circles.
 */
export function kneePlacement(
  bones: IAutoMovieResolvedBones,
  near: ILimb,
  knee: IAutoMovieVector3,
  moved: readonly IMoved[],
): SeedPoint {
  const hip: IAutoMovieVector3 = bones[near.startAt]!.worldPosition;
  const radius: number = AutoMovieCoreVector3.distance(
    hip,
    bones[near.middleAt]!.worldPosition,
  );
  if (radius <= 0) return undefined;
  const toward: IAutoMovieVector3 = AutoMovieCoreVector3.normalize(
    AutoMovieCoreVector3.subtract(hip, knee),
  );
  const caps: ICap[] = [];
  for (const { effector, correction } of moved) {
    const { limb } = effector;
    if (limb === undefined || limb === near) continue;
    const from: IAutoMovieVector3 = bones[limb.startAt]!.worldPosition;
    const mid: IAutoMovieVector3 = bones[limb.middleAt]!.worldPosition;
    const end: IAutoMovieVector3 = bones[limb.endAt]!.worldPosition;
    const fixed: IAutoMovieVector3 = AutoMovieCoreVector3.add(
      end,
      correction,
    );
    const delta: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
      AutoMovieCoreVector3.add(
        knee,
        AutoMovieCoreVector3.subtract(from, hip),
      ),
      fixed,
    );
    const distance: number = AutoMovieCoreVector3.length(delta);
    const reach: number =
      AutoMovieCoreVector3.distance(from, mid) +
      AutoMovieCoreVector3.distance(mid, end);
    if (distance + radius <= reach) continue;
    if (distance === 0 || Math.abs(distance - radius) > reach) return undefined;
    caps.push({
      normal: AutoMovieCoreVector3.scale(delta, 1 / distance),
      limit:
        (reach * reach - distance * distance - radius * radius) /
        (2 * distance * radius),
    });
  }
  function better(best: IBest, point: IAutoMovieVector3): IBest {
    const score: number = AutoMovieCoreVector3.dot(point, toward);
    return score > best.score &&
      caps.every(
        (cap: ICap): boolean =>
          AutoMovieCoreVector3.dot(cap.normal, point) <=
          cap.limit + SPHERE_ROUNDOFF,
      )
      ? { point, score }
      : best;
  }
  const original: IBest = better(
    { point: undefined, score: -Infinity },
    toward,
  );
  const best: SeedPoint =
    original.point !== undefined
      ? original.point
      : directions(toward, caps).reduce(better, original).point;
  return best === undefined
    ? undefined
    : AutoMovieCoreVector3.subtract(
        AutoMovieCoreVector3.addScaled(knee, best, radius),
        hip,
      );
}
