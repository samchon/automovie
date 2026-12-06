import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { resolveCenterOfMassPendulum } from "./resolveCenterOfMassPendulum";
import { CENTER_OF_MASS_PENDULUM } from "./CENTER_OF_MASS_PENDULUM";
import { resolveCenterOfMassFrequency } from "./resolveCenterOfMassFrequency";

describe("resolveCenterOfMassPendulum", (): void => {
  test("scales hip height by the 1.34 pendulum ratio", (): void => {
    assert.equal(resolveCenterOfMassPendulum(1), 1.34);
    assert.ok(Math.abs(resolveCenterOfMassPendulum(0.9) - 1.206) <= 1e-12);
    assert.equal(resolveCenterOfMassPendulum(0), 0);
  });
});


const STANDARD_GRAVITY: number = 9.80665;

function close(actual: number, expected: number, tolerance = 1e-12): void {
  assert.ok(
    Math.abs(actual - expected) <= tolerance,
    `expected ${expected}, received ${actual}`,
  );
}

describe("centre of mass and balance", () => {
  test("uses the hip-height pendulum model and standard gravity by default", () => {
    assert.equal(CENTER_OF_MASS_PENDULUM, 1.34);
    close(resolveCenterOfMassPendulum(0.9), 1.206);
    assert.equal(resolveCenterOfMassPendulum(0), 0);
    assert.equal(resolveCenterOfMassFrequency(STANDARD_GRAVITY), 1);
    assert.equal(resolveCenterOfMassFrequency(0.25, 1), 2);
    for (const [length, gravity] of [
      [0, 1],
      [-1, 1],
      [1, 0],
    ] as const)
      assert.throws(
        () => resolveCenterOfMassFrequency(length, gravity),
        /positive length and gravity/,
      );
  });
});
