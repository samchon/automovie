import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareHumanBodyFitLowest } from "./prepareHumanBodyFitLowest";

test("keeps the first equal support height for a single bearing part", () => {
  const read = prepareHumanBodyFitLowest([[1]]);

  assert.deepEqual(read({ heights: [-1, 0.25, 0.25], of: [2, 1, 1] }), [1]);
  assert.deepEqual(read({ heights: [-1], of: [2] }), []);
  assert.deepEqual(prepareHumanBodyFitLowest([])({ heights: [-1], of: [2] }), []);
});

test("finds each bearing part's lowest owned point in part order", () => {
  const read = prepareHumanBodyFitLowest([[1, 3], [2, 3], [4]]);
  const first = read({
    heights: [-8, 0.04, -0.01, -0.01, -0.03],
    of: [9, 1, 3, 1, 2],
  });

  assert.deepEqual(first, [2, 4]);
  assert.deepEqual(
    read({ heights: [0, -0.08, 0.04], of: [4, 3, 2] }),
    [1, 1, 0],
  );
  assert.deepEqual(first, [2, 4]);
});
