import type { ITrajectoryLimbSwivelKnotsSwivelKnot } from "./ITrajectoryLimbSwivelKnotsSwivelKnot";

import { nclose } from "../../../../../test/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { prepareTrajectoryLimbSwivelKnotsRates } from "./prepareTrajectoryLimbSwivelKnotsRates";

describe("prepareTrajectoryLimbSwivelKnotsRates", () => {
  test("unwraps swivel across +/-180 degrees with rest boundary conditions and splits runs on branch changes", () => {
    const knots: readonly ITrajectoryLimbSwivelKnotsSwivelKnot[] = [
      { time: 0, seeds: { leftArm: { branch: 0, swivel: 170, twist: 10 } } },
      { time: 0.5, seeds: { leftArm: { branch: 0, swivel: -170, twist: 20 } } },
      { time: 1.0, seeds: { leftArm: { branch: 0, swivel: -150, twist: 30 } } },
      { time: 1.5, seeds: { leftArm: { branch: 1, swivel: 25, twist: 0 } } },
    ];
    const rates = prepareTrajectoryLimbSwivelKnotsRates(knots, ["leftArm"]);
    assert.equal(rates.length, 4);

    // Unwrapped values over branch 0: 170 -> 190 -> 210, twist 10 -> 20 -> 30.
    assert.deepEqual(rates[0]!.leftArm!.values, [170, 10]);
    assert.deepEqual(rates[1]!.leftArm!.values, [190, 20]);
    assert.deepEqual(rates[2]!.leftArm!.values, [210, 30]);
    // Rest boundary conditions at run start (k=0) and run end (k=2), positive interior velocity at k=1.
    assert.deepEqual(rates[0]!.leftArm!.velocities, [0, 0]);
    assert.deepEqual(rates[2]!.leftArm!.velocities, [0, 0]);
    assert.ok(rates[1]!.leftArm!.velocities[0]! > 0);
    assert.ok(nclose(rates[1]!.leftArm!.velocities[1]!, rates[1]!.leftArm!.velocities[0]! / 2, 1e-9));

    // Branch 1 at k=3 starts a separate single-knot run at rest.
    assert.deepEqual(rates[3]!.leftArm!.values, [25, 0]);
    assert.deepEqual(rates[3]!.leftArm!.velocities, [0, 0]);
  });

  test("omits twist coordinate when any knot in the run lacks twist and leaves untraced limbs absent", () => {
    const knots: readonly ITrajectoryLimbSwivelKnotsSwivelKnot[] = [
      { time: 0, seeds: { leftArm: { branch: 0, swivel: 10, twist: 5 }, rightArm: { branch: 0, swivel: 0 } } },
      { time: 1, seeds: { leftArm: { branch: 0, swivel: 30 } } },
    ];
    const rates = prepareTrajectoryLimbSwivelKnotsRates(knots, ["leftArm"]);
    assert.deepEqual(rates[0]!.leftArm!.values, [10]);
    assert.deepEqual(rates[1]!.leftArm!.values, [30]);
    assert.equal(rates[0]!.rightArm, undefined);
  });
});
