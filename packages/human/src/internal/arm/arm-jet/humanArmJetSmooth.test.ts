import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { humanArmJetSeed } from "./humanArmJetSeed";
import { humanArmJetSmooth } from "./humanArmJetSmooth";

const TOLERANCE: number = 1e-12;

describe("humanArmJetSmooth", () => {
  test("is the cubic smoothstep with its derivatives inside the unit interval", () => {
    // 3t^2 - 2t^3 at t = 0.25: 5/32, 6t - 6t^2 = 9/8, 6 - 12t = 3.
    near(humanArmJetSmooth(humanArmJetSeed(0.25)), [5 / 32, 9 / 8, 3]);
    near(humanArmJetSmooth(humanArmJetSeed(0.5)), [0.5, 1.5, 0]);
  });

  test("is a constant 0 or 1 outside the interval, with no slope", () => {
    assert.deepEqual(humanArmJetSmooth(humanArmJetSeed(-0.2)), [0, 0, 0]);
    assert.deepEqual(humanArmJetSmooth(humanArmJetSeed(0)), [0, 0, 0]);
    assert.deepEqual(humanArmJetSmooth(humanArmJetSeed(1)), [1, 0, 0]);
    assert.deepEqual(humanArmJetSmooth(humanArmJetSeed(3)), [1, 0, 0]);
  });
});

function near(actual: readonly number[], expected: readonly number[]): void {
  actual.forEach((value: number, k: number): void =>
    assert.ok(Math.abs(value - expected[k]!) <= TOLERANCE, `${actual} vs ${expected}`),
  );
}
