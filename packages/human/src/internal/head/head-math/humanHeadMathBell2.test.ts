import { assert, test } from "../../../../../../test/src/support/unit";
import { humanHeadMathBell2 } from "./humanHeadMathBell2";

test("Two-dimensional head bell is the product of its axes' bells", () => {
  for (const [x, y] of [
    [0, 0],
    [1, 0],
    [0.3, -0.8],
    [-1.5, 2],
  ] as const) {
    const expected: number = Math.exp(-x * x) * Math.exp(-y * y);
    assert.ok(Math.abs(humanHeadMathBell2(x, y) - expected) < 1e-15);
  }
});

test("Two-dimensional head bell is radially symmetric", () => {
  const r: number = 1.2;
  const a: number = humanHeadMathBell2(r, 0);
  const b: number = humanHeadMathBell2(r * Math.SQRT1_2, r * Math.SQRT1_2);
  assert.ok(Math.abs(a - b) < 1e-15);
  assert.ok(Math.abs(a - Math.exp(-r * r)) < 1e-15);
});
