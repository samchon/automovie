import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareHumanFootRelaxLoad } from "./prepareHumanFootRelaxLoad";

test("loads the foot from its start, inclusive, until its end, exclusive", () => {
  const load = prepareHumanFootRelaxLoad(2, 1);
  assert.deepEqual([0.99, 1, 1.5, 1.999, 2].map(load), [0, 1, 1, 1, 0]);
});

test("loads the foot from the beginning of time without a start", () => {
  const load = prepareHumanFootRelaxLoad(0.5);
  assert.deepEqual([-1e9, 0.49, 0.5].map(load), [1, 1, 0]);
});
