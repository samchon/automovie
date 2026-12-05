import type { IAutoMovieVector3 } from "@automovie/interface";
import { glenoidQuadrupedScapula } from "./glenoidQuadrupedScapula";

import type { IQuadrupedPelvisHip } from "./IQuadrupedPelvisHip";

/**
 * The lowest of the hinds' highest root translations at a turn; an
 * unreachable hind counts its horizontal excess below its goal when
 * `extended`, else negative infinity.
 */
export function lowestQuadrupedPelvis(
  hips: readonly IQuadrupedPelvisHip[],
  angle: number,
  margin: number,
  extended: boolean,
): number {
  let low: number = Infinity;
  for (const hip of hips) {
    const at: IAutoMovieVector3 = glenoidQuadrupedScapula(hip.joint, angle);
    const planar: number = Math.sqrt(
      Math.max(
        0,
        (hip.reach.maximum - margin) ** 2 - (hip.goal.x - at.x) ** 2,
      ),
    );
    const along: number = Math.abs(hip.goal.z - at.z);
    const bound: number =
      along <= planar
        ? hip.goal.y - at.y + Math.sqrt(planar * planar - along * along)
        : extended
          ? hip.goal.y - at.y - (along - planar)
          : -Infinity;
    low = Math.min(low, bound);
  }
  return low;
}
