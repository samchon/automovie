import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { preparePlateau } from "./preparePlateau";

describe("preparePlateau", () => {
  test("rises, holds and releases, and is zero outside [start, end)", () => {
    assert.deepEqual([1, 2, 3, 4, 5, 6, 7, 8].map(preparePlateau(2, 4, 5, 7)), [0, 0, 0.5, 1, 1, 0.5, 0, 0]);
  });

  test("omits a stage whose adjacent seconds are equal", () => {
    assert.deepEqual([2, 3, 4].map(preparePlateau(2, 2, 4, 4)), [1, 1, 0]);
  });
});
