import type { AutoMovieHumanSide } from "@automovie/interface";

import type { Lift as DiveLift } from "../body-kinematics/dive/Lift";
import { SECANT as DIVE_SECANT } from "../body-kinematics/dive/SECANT";
import type { IPrepared as IDiveLiftPrepared } from "./dive-lift/IPrepared";

/**
 * Each foot's toe-off roll, solved by secant steps on the planted take-off
 * itself from the flat take-off's dorsiflexion past the unloaded limit
 * (`AutoMovieEngineAnkleDorsiflexion.unloaded`); none for a slide, whose feet stay on the
 * floor.
 *
 * Part of `dive.plan`, which prepares it once per plan.
 * Parameter prepared: What the plan prepared for it.
 * Returns: The plan's `lift`.
 */
export function diveLift(prepared: IDiveLiftPrepared): DiveLift {
  const { kind, excess, rolled }: IDiveLiftPrepared = prepared;
  return ((): DiveLift => {
    if (kind !== "dive") return { left: 0, right: 0 };
    let before: DiveLift = { left: 0, right: 0 };
    let over: DiveLift = excess();
    let now: DiveLift = {
      left: Math.max(0, over.left),
      right: Math.max(0, over.right),
    };
    for (
      let k: number = 0;
      k < DIVE_SECANT && (now.left > 0 || now.right > 0);
      ++k
    ) {
      const after: DiveLift = excess(rolled(now));
      if (after.left <= 0 && after.right <= 0) break;
      function step(side: AutoMovieHumanSide): number {
        if (after[side] <= 0) return now[side];
        const run: number = now[side] - before[side];
        const slope: number = run === 0 ? 0 : (over[side] - after[side]) / run;
        // A roll that did not lower the ankle is stepped by the excess.
        return now[side] + after[side] / (slope > 0 ? slope : 1);
      }
      const next: DiveLift = { left: step("left"), right: step("right") };
      before = now;
      over = after;
      now = next;
    }
    return now;
  })();
}
