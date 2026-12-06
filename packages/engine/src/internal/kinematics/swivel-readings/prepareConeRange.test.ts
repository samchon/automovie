import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareConeRange } from "./prepareConeRange";

function near(actual: number, expected: number): void {
  assert.ok(Math.abs(actual - expected) <= 1e-12, `received ${actual}, expected ${expected}`);
}

describe("prepareConeRange", () => {
  test("bounds the middle sine's radius and the outer component over an interval", () => {
    // Over [0, 90]: 0.5 sin s spans [0, 0.5] and cos s spans [0, 1].
    const range = prepareConeRange({ middle: { a: 0, b: 0, c: 0.5 }, outer: { a: 0, b: 1, c: 0 }, held: 3 })(0, 90)!;
    near(range.rhoHigh, 1);
    near(range.rhoLow, Math.sqrt(0.75));
    near(range.xLow, 0);
    near(range.xHigh, 1);
  });

  test("keeps the radius below one when the sine stays off zero", () => {
    // Over [30, 60]: 0.5 sin s spans [0.25, 0.5 sin 60].
    const range = prepareConeRange({ middle: { a: 0, b: 0, c: 0.5 }, outer: { a: 0.2, b: 0, c: 0 }, held: 3 })(30, 60)!;
    near(range.rhoHigh, Math.sqrt(1 - 0.0625));
    near(range.rhoLow, Math.sqrt(1 - 0.1875));
    near(range.xLow, 0.2);
    near(range.xHigh, 0.2);
  });

  test("has no range where the middle sine reaches a pole", () => {
    assert.equal(prepareConeRange({ middle: { a: 0, b: 0, c: 1 }, outer: { a: 0, b: 1, c: 0 }, held: 3 })(80, 100), null);
  });
});
