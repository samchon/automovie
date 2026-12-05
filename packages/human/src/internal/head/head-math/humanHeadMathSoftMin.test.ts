import { assert, test } from "../../../../../../test/src/support/unit";
import { humanHeadMathSoftMax } from "./humanHeadMathSoftMax";
import { humanHeadMathSoftMin } from "./humanHeadMathSoftMin";

test("Head soft minimum is the plain minimum beyond its width", () => {
  assert.equal(humanHeadMathSoftMin(1, 5, 3), 1);
  assert.equal(humanHeadMathSoftMin(9, 5, 3), 5);
});

test("Head soft minimum is the mirror of the soft maximum", () => {
  for (const [a, b] of [
    [4, 4],
    [4, 5.5],
    [-1, 0.2],
  ] as const)
    assert.equal(humanHeadMathSoftMin(a, b, 3), -humanHeadMathSoftMax(-a, -b, 3));
  assert.equal(humanHeadMathSoftMin(4, 4, 3), 3.5);
});
