import { AutoMovieEngineGravity } from "@automovie/engine";

import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { EQUINE_PITCH_TURN } from "./EQUINE_PITCH_TURN";
import type { IEquinePitchPlan } from "./IEquinePitchPlan";
import { planEquinePitch } from "./planEquinePitch";

describe("planEquinePitch", (): void => {
  const plan: IEquinePitchPlan = planEquinePitch({ y: 1.1, z: 0.2 }, 1, 1.3, 1.8, 2.2);

  test("turns through the measured jump rotation, centred on the flight", (): void => {
    assert.equal(plan.turn, -EQUINE_PITCH_TURN);
    assert.ok(nclose(plan.rise, (EQUINE_PITCH_TURN * 0.5) / 2, 1e-12));
    // Rising by half the turn at takeoff, falling by the other half at landing.
    assert.ok(nclose(plan.rise + plan.turn * 0.5, -plan.rise, 1e-12));
  });

  test("launches so the airborne arc lands where the absorption begins", (): void => {
    const g: number = AutoMovieEngineGravity.STANDARD;
    const flight: number = 0.5;
    const push: number = 0.3;
    const absorb: number = 0.4;
    // Height reached at landing along the push and flight equals the height the absorption decelerates from.
    const atLanding: number = (plan.launch * push) / 2 + plan.launch * flight - (g * flight * flight) / 2;
    const fromAbsorb: number = (-(plan.launch - g * flight) * absorb) / 2;
    assert.ok(nclose(atLanding, fromAbsorb, 1e-12));
  });
});
