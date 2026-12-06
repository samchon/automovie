import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IPrepareSupportLiftTrajectoryTrajectory } from "./IPrepareSupportLiftTrajectoryTrajectory";
import { prepareSupportLiftTrajectory } from "./prepareSupportLiftTrajectory";

/** Rounding of a quintic's evaluation, metres. */
const ROUNDING: number = 1e-12;

/** The bump's height, metres: the 11 mm a held leg once sank by. */
const BUMP: number = 0.011;

/** The lift's tolerance, metres: the limb solver's millimetre. */
const TOLERANCE: number = 1e-3;

/** A lift rising 11 mm at a quarter and back by the middle, zero at 0, 0.5 and 1. */
function lift(s: number): number {
  return BUMP * Math.sin(2 * Math.PI * s) ** 2;
}

describe("prepareSupportLiftTrajectory", () => {
  // Knots by AutoKnots over the share, no finer than a 64th.
  const fitted: number[] = [];
  const trajectory: IPrepareSupportLiftTrajectoryTrajectory =
    prepareSupportLiftTrajectory(1 / 64, (s: number): number => {
      fitted.push(s);
      return lift(s);
    });

  test("reads the bump at its quarter within the solver's millimetre", () => {
    // A tessellation judged only at interval middles would read none there.
    assert.ok(Math.abs(trajectory.read(0.25) - BUMP) <= TOLERANCE);
  });

  test("reads the exact lift at every fitted share, both ends among them", () => {
    assert.ok(fitted.includes(0));
    assert.ok(fitted.includes(1));
    for (const s of fitted)
      assert.ok(Math.abs(trajectory.read(s) - lift(s)) <= ROUNDING, `share ${s}`);
  });

  test("holds the ends outside the interval", () => {
    assert.ok(Math.abs(trajectory.read(-1)) <= ROUNDING);
    assert.ok(Math.abs(trajectory.read(2) - lift(1)) <= ROUNDING);
  });
});
