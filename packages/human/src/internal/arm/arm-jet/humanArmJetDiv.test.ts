import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { humanArmJetC } from "./humanArmJetC";
import { humanArmJetDiv } from "./humanArmJetDiv";
import { humanArmJetSeed } from "./humanArmJetSeed";

const TOLERANCE: number = 1e-12;

describe("humanArmJetDiv", () => {
  test("gives the reciprocal's derivatives -1/x^2 and 2/x^3", () => {
    near(humanArmJetDiv(humanArmJetC(1), humanArmJetSeed(2)), [0.5, -0.25, 0.25]);
  });

  test("follows the quotient rule", () => {
    // x / (x + 1) at x = 1: 1 / (x + 1)^2 = 1/4, -2 / (x + 1)^3 = -1/4.
    near(humanArmJetDiv(humanArmJetSeed(1), [2, 1, 0]), [0.5, 0.25, -0.25]);
  });

  test("inverts multiplication by a constant", () => {
    near(humanArmJetDiv([6, 3, -9], humanArmJetC(3)), [2, 1, -3]);
  });
});

function near(actual: readonly number[], expected: readonly number[]): void {
  actual.forEach((value: number, k: number): void =>
    assert.ok(Math.abs(value - expected[k]!) <= TOLERANCE, `${actual} vs ${expected}`),
  );
}
