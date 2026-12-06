import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { place } from "./place";

test("adds the scaled chart axes to the origin", () => {
  // (1, 2, 3) + 2·(1, 0, 0) + 5·(0, 0, 1).
  assert.deepEqual(place({ origin: [1, 2, 3], u: [1, 0, 0], v: [0, 0, 1] }, 2, 5), [3, 2, 8]);
  // A frame standing on +Y and +Z.
  assert.deepEqual(place({ origin: [0, 0, 0], u: [0, 1, 0], v: [0, 0, 1] }, -4, 6), [0, -4, 6]);
});
