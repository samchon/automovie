import { assert, describe, test } from "../../../../../../test/src/support/unit";

import type { IIncrementBody } from "./IIncrementBody";
import { increment } from "./increment";

/** Radians per degree. */
const RADIAN: number = Math.PI / 180;

/** Winter's segment mass fractions (Biomechanics and Motor Control of Human Movement, Table 4.1). */
const TRUNK: number = 0.678;
const THIGHS: number = 2 * 0.1;
const SHANKS: number = 2 * 0.0465;
const FEET: number = 2 * 0.0145;

/** A rider with a 0.5 m trunk, 0.45 m thighs and 0.43 m shanks. */
const RIDER: IIncrementBody = {
  profile: { mass: 70 },
  measure: { shoulderHeight: 1.5, hipHeight: 1, thigh: 0.45, shank: 0.43 },
};

/** Whether two angles agree to a few binary64 rounding units of their size. */
function near(actual: number, expected: number): boolean {
  return Math.abs(actual - expected) <= 1e-13 * Math.abs(expected);
}

describe("increment", () => {
  test("returns the lean itself when only the trunk turns about the pivot", () => {
    // With the hip at the pivot and no legs, the trunk's swept momentum
    // m r^2 lean equals its inertia m r^2 times the lean.
    const trunkOnly: IIncrementBody = {
      profile: RIDER.profile,
      measure: { ...RIDER.measure, thigh: 0, shank: 0 },
    };
    assert.ok(near(increment(trunkOnly, 0, 20), 20));
  });

  test("shrinks the trunk's turn when the seat hangs below the pivot", () => {
    const hang: number = 2;
    const lean: number = 20 * RADIAN;
    const r: number = 0.626 * 0.5;
    const body: IIncrementBody = {
      profile: RIDER.profile,
      measure: { ...RIDER.measure, thigh: 0, shank: 0 },
    };
    // The trunk's centre turns from (0, r - h) to (-r sin a, r cos a - h);
    // the level thighs, shanks and feet hang as point masses at (0, -h).
    const swept: number = TRUNK * (r * r * lean - hang * r * Math.sin(lean));
    const inertia: number =
      (TRUNK / 2) * ((r - hang) ** 2 + r * r - 2 * r * hang * Math.cos(lean) + hang * hang) +
      (THIGHS + SHANKS + FEET) * hang * hang;
    assert.ok(near(increment(body, hang, 20), Math.abs(swept) / inertia / RADIAN));
  });

  test("adds the shanks' and feet's swing from hanging to level", () => {
    // No lean and the hip at the pivot: only the lower legs turn, about
    // knees a thigh ahead, from straight down to straight ahead.
    const thigh: number = 0.45;
    const shank: number = 0.43;
    const a: number = 0.433 * shank;
    const trunk: number = 0.626 * 0.5;
    const swept: number =
      SHANKS * (thigh * a + (a * a * Math.PI) / 2) +
      FEET * (thigh * shank + (shank * shank * Math.PI) / 2);
    const inertia: number =
      TRUNK * trunk * trunk +
      THIGHS * (0.433 * thigh) ** 2 +
      (SHANKS / 2) * (thigh * thigh + a * a + (thigh + a) ** 2) +
      (FEET / 2) * (thigh * thigh + shank * shank + (thigh + shank) ** 2);
    assert.ok(near(increment(RIDER, 0, 0), swept / inertia / RADIAN));
  });

  test("keeps the same turn for any body mass", () => {
    // Doubling every mass doubles both momentum and inertia exactly.
    for (const hang of [0, 0.8, 2])
      assert.equal(
        increment({ ...RIDER, profile: { mass: 140 } }, hang, 20),
        increment(RIDER, hang, 20),
      );
  });
});
