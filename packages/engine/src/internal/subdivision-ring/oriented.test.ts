import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { oriented } from "./oriented";

describe("oriented", () => {
  test("normalizes the normal on the side of the turn", () => {
    assert.deepEqual(oriented([0, 0, 2], [0, 0, 1], 0), [0, 0, 1]);
    assert.deepEqual(oriented([0, 0, 2], [1, 0, -1], 0), [-0, -0, -1]);
    // A turn perpendicular to the normal keeps it.
    assert.deepEqual(oriented([0, 3, 0], [1, 0, 0], 0), [0, 1, 0]);
  });
});
