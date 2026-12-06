import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { flattenSectionFrame } from "./flattenSectionFrame";

describe("flattenSectionFrame", () => {
  test("lists origin, u and v in order", () => {
    assert.deepEqual(
      flattenSectionFrame({ origin: [1, 2, 3], u: [4, 5, 6], v: [7, 8, 9] }),
      [1, 2, 3, 4, 5, 6, 7, 8, 9],
    );
  });
});
