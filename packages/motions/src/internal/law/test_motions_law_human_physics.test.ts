import type {
  IAutoMovieMotionHumanBalance,
  IAutoMovieVector3,
} from "@automovie/interface";
import { assert } from "../../../../../test/src/support/unit";

import { shift as humanPhysicsShift } from "./human-physics-2/shift";
import { fixed as humanPhysicsFixed } from "./human-physics/fixed";
import { prepareWeightAt as humanPhysicsPrepareWeightAt } from "./human-physics/prepareWeightAt";
import { prepareDuring as humanPhysicsPrepareDuring } from "./human-physics/prepareDuring";
import { prepareSupportOffset as humanPhysicsPrepareSupportOffset } from "./human-physics/prepareSupportOffset";
import { nclose } from "../../../../../test/src/features/internal/nclose";
import { throwsError } from "../../../../../test/src/features/internal/throwsError";

export function test_motions_law_human_physics(): void {
  // 1. The request merged with the law's recommendation.
  const law: Parameters<typeof humanPhysicsShift>[1] = {
    balance: { from: { event: "start" }, to: { event: "end" }, weight: 0.5 },
  };
  const shifted: ReturnType<typeof humanPhysicsShift> = humanPhysicsShift(
    { balance: { by: "hips" } },
    law,
  );
  assert.ok(
    humanPhysicsShift({}, law) === null &&
    shifted !== null &&
    shifted.by === "hips" &&
    shifted.weight === 0.5 &&
    shifted.from.event === "start" &&
    shifted.ramp.in === 0,
    "no request, no shift; the law's bounds and weight",
  );

  // 2. Refusals.
  assert.ok(
    throwsError((): unknown => humanPhysicsShift({ balance: { by: "hips" } })) &&
    throwsError((): unknown => humanPhysicsShift({ balance: { by: "hips", weight: 1.5 } }, law)) &&
    throwsError((): unknown => humanPhysicsFixed({ balance: { by: "trunk" } }, "the pose is fixed", law)) &&
    !throwsError((): unknown => humanPhysicsFixed({ balance: { by: "trunk", weight: 0 } }, "the pose is fixed", law)),
    "an incomplete or out-of-range request, and a part the law cannot move",
  );

  // 3. The window's weight.
  const window: NonNullable<IAutoMovieMotionHumanBalance.Window> = {
    by: "hips",
    weight: 0.8,
    start: 1,
    end: 3,
    ramp: { in: 0.5, out: 0.5 },
  };
  // A minimum-jerk ramp is at half weight at its midpoint.
  const edge: number = 0.4;
  const weightAt = humanPhysicsPrepareWeightAt(window);
  const supported = humanPhysicsPrepareWeightAt(
    humanPhysicsPrepareDuring(window)(1.5, 2.5),
  );
  assert.ok(
    nclose(weightAt(1.25), edge, ROUNDING) &&
    nclose(weightAt(2.75), edge, ROUNDING) &&
    weightAt(2) === 0.8 &&
    weightAt(0.5) === 0 &&
    weightAt(3.5) === 0 &&
    supported(1.25) === 0 &&
    supported(2) === 0.8,
    "eased over the ramps, none outside or off the phase",
  );

  // 4. The support offset.
  function square(
    x: number,
    z: number,
  ): IAutoMovieMotionHumanBalance.ISupport {
    return {
      centre: { x, y: 0.9, z },
      points: [
        { x: -0.1, y: 0, z: -0.1 },
        { x: 0.1, y: 0, z: -0.1 },
        { x: 0.1, y: 0, z: 0.1 },
        { x: -0.1, y: 0, z: 0.1 },
      ],
    };
  }
  const left: IAutoMovieVector3 = { x: -1, y: 0, z: 0 };
  const supportOffset = humanPhysicsPrepareSupportOffset();
  assert.ok(
    nclose(supportOffset(square(0.3, 0), left)!, 0.2, ROUNDING) &&
    supportOffset(square(0, 0), left) === 0 &&
    supportOffset(square(0.3, 0.5), left) === null,
    "the least move onto the hull",
  );
}

/** Rounding of a minimum-jerk share, units of weight. */
const ROUNDING: number = 1e-12;
