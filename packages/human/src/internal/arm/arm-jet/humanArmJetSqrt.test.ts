import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { humanArmJetMul } from "./humanArmJetMul";
import { humanArmJetSeed } from "./humanArmJetSeed";
import { humanArmJetSqrt } from "./humanArmJetSqrt";

const TOLERANCE: number = 1e-12;

describe("humanArmJetSqrt", () => {
  test("gives 1/(2 sqrt x) and -1/(4 x^(3/2)) as the derivatives", () => {
    near(humanArmJetSqrt(humanArmJetSeed(4)), [2, 0.25, -1 / 32]);
  });

  test("undoes squaring for a positive argument", () => {
    near(humanArmJetSqrt(humanArmJetMul(humanArmJetSeed(3), humanArmJetSeed(3))), [3, 1, 0]);
  });
});

function near(actual: readonly number[], expected: readonly number[]): void {
  actual.forEach((value: number, k: number): void =>
    assert.ok(Math.abs(value - expected[k]!) <= TOLERANCE, `${actual} vs ${expected}`),
  );
}
