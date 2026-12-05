import { assert, test } from "../../../../../../test/src/support/unit";
import { humanHeadMathRounded } from "./humanHeadMathRounded";

test("Rounded head intersection is the plain maximum away from the edge", () => {
  assert.equal(humanHeadMathRounded(-5, -1, 2), -1);
  assert.equal(humanHeadMathRounded(3, -8, 2), 3);
});

test("Rounded head intersection is a circle of its radius at a square corner", () => {
  // Two half-planes x <= 0 and y <= 0: the rounded corner is the quarter
  // circle of radius r about (-r, -r).
  const r: number = 2;
  const a: number = Math.cos(Math.PI / 4) * r - r;
  assert.ok(Math.abs(humanHeadMathRounded(a, a, r)) < 1e-15);
  assert.equal(humanHeadMathRounded(0, 0, r), Math.hypot(r, r) - r);
  assert.ok(Math.abs(humanHeadMathRounded(1, 1, r) - (Math.hypot(3, 3) - r)) < 1e-15);
});
