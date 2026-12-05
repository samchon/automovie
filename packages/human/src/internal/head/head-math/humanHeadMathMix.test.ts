import { assert, test } from "../../../../../../test/src/support/unit";
import { humanHeadMathMix } from "./humanHeadMathMix";

test("Head mix interpolates and extrapolates along the segment", () => {
  assert.deepEqual(humanHeadMathMix([2, 4], [6, -4], 0), [2, 4]);
  assert.deepEqual(humanHeadMathMix([2, 4], [6, -4], 1), [6, -4]);
  assert.deepEqual(humanHeadMathMix([2, 4], [6, -4], 0.25), [3, 2]);
  assert.deepEqual(humanHeadMathMix([2, 4], [6, -4], 1.5), [8, -8]);
});
