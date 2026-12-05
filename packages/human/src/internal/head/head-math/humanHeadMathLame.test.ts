import { assert, test } from "../../../../../../test/src/support/unit";
import { humanHeadMathLame } from "./humanHeadMathLame";

test("Lame field is the circle norm at n = 2 and the taxicab norm at n = 1", () => {
  assert.equal(humanHeadMathLame(3, 4, 2), 5);
  assert.equal(humanHeadMathLame(-3, 4, 2), 5);
  assert.equal(humanHeadMathLame(3, -4, 1), 7);
});

test("Lame field is one on the unit super-ellipse and tends to the max norm", () => {
  const n: number = 4;
  const a: number = 0.6;
  const b: number = (1 - a ** n) ** (1 / n);
  assert.ok(Math.abs(humanHeadMathLame(a, b, n) - 1) < 1e-15);
  assert.ok(Math.abs(humanHeadMathLame(0.5, 0.9, 200) - 0.9) < 1e-3);
});
