import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { settleVolumeFromUnitTrial } from "./settleVolumeFromUnitTrial";

describe("settleVolumeFromUnitTrial", () => {
  test("takes the square-root guess when the volume is quadratic in the factor", () => {
    const trials: number[] = [];
    const factor: number = settleVolumeFromUnitTrial(2, 8, (f: number): number => {
      trials.push(f);
      return 8 * f * f;
    });
    // sqrt(2 / 8) reaches the target at once.
    assert.equal(factor, 0.5);
    assert.deepEqual(trials, [0.5]);
  });

  test("reaches a cubic volume's factor by secant steps", () => {
    const factor: number = settleVolumeFromUnitTrial(8, 1, (f: number): number => f ** 3);
    assert.ok(Math.abs(factor - 2) <= 1e-6, `${factor}`);
  });

  test("never trials a secant factor below 0.1 and stops when the volume stalls", () => {
    const trials: number[] = [];
    const target: number = 1 / 1024;
    const factor: number = settleVolumeFromUnitTrial(target, 1, (f: number): number => {
      trials.push(f);
      return f;
    });
    // The first guess is sqrt(1 / 1024); each secant toward 1 / 1024 clamps
    // to 0.1, and two equal volumes stop the search.
    assert.deepEqual(trials, [1 / 32, 0.1, 0.1]);
    assert.equal(factor, 0.1);
  });
});
