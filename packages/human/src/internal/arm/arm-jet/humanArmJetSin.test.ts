import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { humanArmJetMul } from "./humanArmJetMul";
import { humanArmJetSeed } from "./humanArmJetSeed";
import { humanArmJetSin } from "./humanArmJetSin";

const TOLERANCE: number = 1e-12;

describe("humanArmJetSin", () => {
  test("gives sine with cosine and minus sine as its derivatives", () => {
    const x: number = 0.7;
    near(humanArmJetSin(humanArmJetSeed(x)), [Math.sin(x), Math.cos(x), -Math.sin(x)]);
  });

  test("follows the chain rule through an inner function", () => {
    // sin(x^2): 2x cos(x^2), 2 cos(x^2) - 4x^2 sin(x^2).
    const x: number = 1.3;
    const inner = humanArmJetMul(humanArmJetSeed(x), humanArmJetSeed(x));
    const s: number = Math.sin(x * x);
    const c: number = Math.cos(x * x);
    near(humanArmJetSin(inner), [s, 2 * x * c, 2 * c - 4 * x * x * s]);
  });
});

function near(actual: readonly number[], expected: readonly number[]): void {
  actual.forEach((value: number, k: number): void =>
    assert.ok(Math.abs(value - expected[k]!) <= TOLERANCE, `${actual} vs ${expected}`),
  );
}
