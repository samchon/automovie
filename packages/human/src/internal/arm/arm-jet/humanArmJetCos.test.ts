import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { humanArmJetCos } from "./humanArmJetCos";
import { humanArmJetSeed } from "./humanArmJetSeed";

const TOLERANCE: number = 1e-12;

describe("humanArmJetCos", () => {
  test("gives cosine with minus sine and minus cosine as its derivatives", () => {
    const x: number = 2.1;
    near(humanArmJetCos(humanArmJetSeed(x)), [Math.cos(x), -Math.sin(x), -Math.cos(x)]);
  });

  test("scales the derivatives by the inner slope", () => {
    // cos(3t) at t = 0.4 seeded with slope 3.
    const x: number = 1.2;
    near(humanArmJetCos(humanArmJetSeed(x, 3)), [Math.cos(x), -3 * Math.sin(x), -9 * Math.cos(x)]);
  });
});

function near(actual: readonly number[], expected: readonly number[]): void {
  actual.forEach((value: number, k: number): void =>
    assert.ok(Math.abs(value - expected[k]!) <= TOLERANCE, `${actual} vs ${expected}`),
  );
}
