import { assert, test } from "../../../../../../test/src/support/unit";
import { humanHeadMathUniform } from "./humanHeadMathUniform";

test("Head uniform stations include both ends at equal pitch", () => {
  assert.deepEqual(humanHeadMathUniform(10, 20, 5), [10, 12.5, 15, 17.5, 20]);
  assert.deepEqual(humanHeadMathUniform(3, -3, 2), [3, -3]);
  assert.deepEqual(humanHeadMathUniform(0, 9, 4), [0, 3, 6, 9]);
});
