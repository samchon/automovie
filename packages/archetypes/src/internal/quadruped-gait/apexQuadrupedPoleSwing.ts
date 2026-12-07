import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IQuadrupedPoleSwingBar } from "./IQuadrupedPoleSwingBar";
import type { IQuadrupedPoleSwingClearance } from "./IQuadrupedPoleSwingClearance";
import type { IQuadrupedPoleSwingCrossing } from "./IQuadrupedPoleSwingCrossing";
import type { IQuadrupedPoleSwingProbe } from "./IQuadrupedPoleSwingProbe";
import { QUADRUPED_POLE_SWING_BAR } from "./QUADRUPED_POLE_SWING_BAR";

/**
 * The apex a swing needs to clear the poles it crosses.
 * @param poles The footing's prepared pole clearances.
 * @param knots The swing's fixed samples with their eased shares and rises.
 * @param path The terminal bar at a swing knot before its lift.
 * @returns The apex, metres above the ground; zero when the swing crosses no
 * pole.
 */
export function apexQuadrupedPoleSwing(
  poles: readonly IQuadrupedPoleSwingClearance[],
  knots: readonly IQuadrupedPoleSwingProbe[],
  path: (knot: IQuadrupedPoleSwingProbe) => IQuadrupedPoleSwingBar,
): number {
  let needed: number = 0;
  for (const knot of knots) {
    const lift: number = knot.rise;
    const bar: IQuadrupedPoleSwingBar = path(knot);
    for (let j: number = 0; j <= QUADRUPED_POLE_SWING_BAR; j++) {
      const at: IAutoMovieVector3 = AutoMovieEngineVector3.addScaled(
        bar.ground,
        bar.axis,
        j / QUADRUPED_POLE_SWING_BAR,
      );
      for (const { reach, reachSquared, across } of poles) {
        const { distance, height }: IQuadrupedPoleSwingCrossing = across(at);
        if (distance < reach)
          needed = Math.max(
            needed,
            (height + Math.sqrt(reachSquared - distance * distance) - at.y) /
              lift,
          );
      }
    }
  }
  return needed;
}
