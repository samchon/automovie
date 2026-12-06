import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { settleSweepVolume } from "./settleSweepVolume";

describe("settleSweepVolume", () => {
  test("reads the unit volume first and reaches a quadratic volume's factor at once", () => {
    const trials: number[] = [];
    const factor: number = settleSweepVolume(2, (f: number): number => {
      trials.push(f);
      return 8 * f * f;
    });
    // The unit trial reads 8; sqrt(2 / 8) = 0.5 meets the target exactly.
    assert.deepEqual(trials, [1, 0.5]);
    assert.equal(factor, 0.5);
  });

  test("settles a cubic volume to its cube-root factor", () => {
    const factor: number = settleSweepVolume(27, (f: number): number => f ** 3);
    assert.ok(Math.abs(factor - 3) <= 1e-6, `${factor}`);
  });
});
