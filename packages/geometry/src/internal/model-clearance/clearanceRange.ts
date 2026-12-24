import type { IAutoMovieVector3 } from "@automovie/interface";

import type { GjkEnclosure } from "../physical-shape/gjk/GjkEnclosure";
import type { IGjkInterval } from "../physical-shape/gjk/IGjkInterval";
import { toGjkExactInterval as exact } from "../physical-shape/gjk/toGjkExactInterval";
import type { IClearanceSolid } from "./IClearanceSolid";

// JoltPhysics 7f019b736a Jolt/Geometry/RayAABox.h:136-171,
// UnitTests/Geometry/RayAABoxTests.cpp:11-85. Intersect the three closed
// slabs of the widened difference. Both signs of travel are admissible.
export function clearanceRange(
  moving: IClearanceSolid, fixed: IClearanceSolid, direction: IAutoMovieVector3,
  gap: number, math: GjkEnclosure,
): IGjkInterval | null {
  let low: number = -Infinity;
  let high: number = Infinity;
  const radius: number = math.addUpper(
    math.addUpper(moving.radius, fixed.radius),
    gap,
  );
  for (const key of ["x", "y", "z"] as const) {
    const axis: number = direction[key];
    const min: number = math.addLower(
      math.addLower(fixed.min[key], -moving.max[key]),
      -radius,
    );
    const max: number = math.addUpper(
      math.addUpper(fixed.max[key], -moving.min[key]),
      radius,
    );
    if (axis === 0) {
      if (min > 0 || max < 0) return null;
      continue;
    }
    const span: IGjkInterval = math.divide(
      axis < 0 ? [-max, -min] : [min, max],
      exact(Math.abs(axis)),
    );
    low = Math.max(low, span[0]);
    high = Math.min(high, span[1]);
    if (low > high) return null;
  }
  // Slab intersection leaves +/-Infinity sentinels when travel is parallel to all slabs, or division overflows.
  if (low === -Infinity || high === Infinity)
    throw new RangeError(`Unbounded travel for ${moving.name} against ${fixed.name} in [${low}, ${high}] m`);
  return [low, high];
}
