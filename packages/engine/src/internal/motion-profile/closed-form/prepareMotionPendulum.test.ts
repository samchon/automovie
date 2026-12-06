import type { IAutoMovieMotionProfilePendulum } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { STANDARD_GRAVITY } from "../../physical-gravity/STANDARD_GRAVITY";
import type { IPreparedMotionPendulum } from "./IPreparedMotionPendulum";
import { prepareMotionPendulum } from "./prepareMotionPendulum";

function pendulum(release: number, rest: number = 10): IAutoMovieMotionProfilePendulum {
  return { type: "pendulum", release, start: 0, pendulum: { mass: 1, arm: 1, moment: 1, rest } };
}

describe("prepareMotionPendulum", () => {
  test("reads the amplitude from rest in radians, signed with the release", () => {
    assert.equal(prepareMotionPendulum(pendulum(100)).amplitude, (90 * Math.PI) / 180);
    assert.equal(prepareMotionPendulum(pendulum(-80)).amplitude, (-90 * Math.PI) / 180);
  });

  test("prepares k = sin(θ0/2), k' = cos(θ0/2), m = k^2 and the quarter period K(m)", () => {
    const prepared: IPreparedMotionPendulum = prepareMotionPendulum(pendulum(100));
    assert.ok(Math.abs(prepared.k - Math.SQRT1_2) < 1e-15);
    assert.ok(Math.abs(prepared.complement - Math.SQRT1_2) < 1e-15);
    assert.equal(prepared.parameter, prepared.k * prepared.k);
    // K(1/2) = Γ(1/4)^2 / (4 sqrt(π)) (DLMF 19.20.2).
    assert.ok(Math.abs(prepared.quarter - 1.8540746773013719) < 1e-14);
    assert.equal(prepared.omega, Math.sqrt(STANDARD_GRAVITY));
  });

  test("reads K(0) = π/2 for a release at rest", () => {
    const prepared: IPreparedMotionPendulum = prepareMotionPendulum(pendulum(10));
    assert.equal(prepared.k, 0);
    assert.ok(Math.abs(prepared.quarter - Math.PI / 2) < 1e-15);
  });

  test("refuses a figure that is not positive and a release at or beyond the inverted balance", () => {
    for (const axis of ["mass", "moment", "arm"] as const)
      assert.throws(
        () => prepareMotionPendulum({ ...pendulum(20), pendulum: { mass: 1, arm: 1, moment: 1, rest: 0, [axis]: 0 } }),
        new RegExp(`pendulum.${axis} 0 is not positive`),
      );
    assert.throws(() => prepareMotionPendulum(pendulum(190)), /180 degrees from rest/);
    assert.throws(() => prepareMotionPendulum(pendulum(-170)), /180 degrees from rest/);
  });
});
