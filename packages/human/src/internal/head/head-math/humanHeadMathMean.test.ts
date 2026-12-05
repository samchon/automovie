import { assert, test } from "../../../../../../test/src/support/unit";
import { humanHeadMathMean } from "./humanHeadMathMean";

test("Head mean is the arithmetic mean", () => {
  assert.equal(humanHeadMathMean([7]), 7);
  assert.equal(humanHeadMathMean([1, 2, 3, 6]), 3);
  assert.equal(humanHeadMathMean([-4, 4, 1.5]), 0.5);
});
