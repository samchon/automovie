import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { combinedSinusoids } from "./combinedSinusoids";

describe("combinedSinusoids", () => {
  test("adds two weighted waves coefficient by coefficient", () => {
    // 1 * (-6, -4, -2) + 3 * (0, 0, 1) = (-6, -4, 1).
    assert.deepEqual(combinedSinusoids({ a: -6, b: -4, c: -2 }, 1, { a: 0, b: 0, c: 1 }, 3), { a: -6, b: -4, c: 1 });
  });
});
