import { assert, test } from "../../../../../../test/src/support/unit";
import { humanHeadMathSoftMax } from "./humanHeadMathSoftMax";

test("Head soft maximum is the plain maximum beyond its width", () => {
  assert.equal(humanHeadMathSoftMax(1, 5, 3), 5);
  assert.equal(humanHeadMathSoftMax(9, 5, 3), 9);
  assert.equal(humanHeadMathSoftMax(2, 5, 3), 5);
});

test("Head soft maximum adds width over six where the arguments meet", () => {
  assert.equal(humanHeadMathSoftMax(4, 4, 3), 4.5);
  assert.ok(humanHeadMathSoftMax(4, 5, 3) > 5);
});

test("Head soft maximum is C2 at the edge of its blend", () => {
  // f(a) = soft max(a, 0) near a = -w: value, slope and curvature continuous.
  const w: number = 3;
  const f = (a: number): number => humanHeadMathSoftMax(a, 0, w);
  const e: number = 1e-3;
  const d1: number = (f(-w + e) - f(-w)) / e;
  const d2: number = (f(-w + 2 * e) - 2 * f(-w + e) + f(-w)) / (e * e);
  assert.ok(Math.abs(f(-w)) < 1e-15);
  assert.ok(Math.abs(d1) < 1e-5);
  assert.ok(Math.abs(d2) < 1e-2);
});
