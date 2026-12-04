import type { AutoMovieArchetypeSiegeEngine } from "../../../weapons/AutoMovieArchetypeSiegeEngine";
import type { ESTIMATES } from "../SiegeArm";
import * as SiegeClearance from "../SiegeClearance";

import { cradle } from "./cradle";
import { CORD_RADIUS } from "./CORD_RADIUS";

/**
 * Design a representable moving section at the complete support boundary.
 * Parameter d: Drawn source dimensions and complete degree travel interval.
 * Parameter e: Existing authored frame/control stock; beam caps the moving
 * diameter.
 * Returns: Admitted moving radius, metres.
 */
export function radius(
  d: Readonly<
    Partial<Record<AutoMovieArchetypeSiegeEngine.Dimension, number>>
  >,
  e: typeof ESTIMATES,
): number {
  const height: number = d.axleHeight!;
  const long: number = d.armLength!;
  const first: number = -d.cocked!;
  const last: number = d.reach!;
  return SiegeClearance.radius(e.beam / 2, (radius: number): boolean => {
    if (
      SiegeClearance.cylinder(
        { x: 0, y: height, z: -d.shortArm! },
        { x: 0, y: height, z: long },
        radius,
        height,
        first,
        last,
      ) <= 0
    )
      return false;
    for (const box of cradle(height, long, radius))
      if (SiegeClearance.box(box.at, box.size, height, first, last) <= 0)
        return false;
    for (const offset of [0, height + radius - height])
      for (const sign of [-1, 1] as const)
        if (
          SiegeClearance.minimum(
            height,
            offset,
            long + sign * CORD_RADIUS,
            first,
            last,
          ) <= 0
        )
          return false;
    return true;
  });
}
