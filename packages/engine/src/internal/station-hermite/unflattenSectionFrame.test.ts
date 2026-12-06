import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { unflattenSectionFrame } from "./unflattenSectionFrame";

describe("unflattenSectionFrame", () => {
  test("reads origin, u and v from nine numbers without renormalizing", () => {
    assert.deepEqual(unflattenSectionFrame([1, 2, 3, 0, 0, 2, 0, 3, 0]), {
      origin: [1, 2, 3],
      u: [0, 0, 2],
      v: [0, 3, 0],
    });
  });
});
