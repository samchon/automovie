import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { listed } from "./listed";

test("adds half the weighted frontal inclination to a section's roll, its pitch and yaw kept", () => {
  assert.deepEqual(listed([10, 2, -3], 8, 0.5), [10, 4, -3]);
  assert.deepEqual(listed(undefined, -6, 1), [0, -3, 0]);
  assert.deepEqual(listed([1, 2, 3], 8, 0), [1, 2, 3]);
});
