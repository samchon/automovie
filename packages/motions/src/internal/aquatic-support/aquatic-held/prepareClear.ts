import { AutoMovieEngineFilmTolerance } from "@automovie/engine";
import type { IAutoMovieMotionHumanAuditTangle } from "@automovie/interface";
import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";

import { prepareDeepest } from "./prepareDeepest";
import type { IHeld as IAquaticHeldHeld } from "./IHeld";
import type { IReading as IAquaticHeldReading } from "./IReading";

/**
 * Refuse a hold whose arm passes into its own body at an instant its closed
 * form is decided. The reading is the tangle audit's own, one pose at a time
 * (`AutoMovieMotionHumanAuditTangle.pose`): the same colliders, the same
 * reference depths and the same limit, the skin's give (`BUILT`), so an arm
 * admitted at these instants reads clear there in the verdict. A failing
 * instant refuses rather than hands its stretch to the arm planner, whose
 * optimised end would not meet the seeded hold.
 * Parameter body: The body.
 * Parameter sides: The held arms.
 * Parameter readings: The poses read.
 * Parameter fix: What the author changes when an arm does not clear.
 */
export function prepareClear(
  tangled: ReturnType<typeof prepareDeepest>,
): IAquaticHeldHeld["clear"] {
  return (readings: readonly IAquaticHeldReading[], fix: string): void => {
    for (const { time, pose } of readings) {
      const worst: IAutoMovieMotionHumanAuditTangle.IPair | undefined =
        tangled(pose);
      if (worst !== undefined)
        throw new AutoMovieMotionHumanRefusal({
          kind: "reach",
          axis: "clearance",
          value: {
            seconds: time,
            a: worst.a,
            b: worst.b,
            depth: worst.depth,
          },
          feasible: {
            kind: "range",
            minimum: 0,
            maximum: AutoMovieEngineFilmTolerance.SELF,
            unit: "m",
          },
          reason: `the ${worst.a} lies ${(worst.depth * 1000).toFixed(1)} mm in the ${worst.b} at ${time.toFixed(3)} s while the hand holds its control`,
          fix,
        });
    }
  };
}
