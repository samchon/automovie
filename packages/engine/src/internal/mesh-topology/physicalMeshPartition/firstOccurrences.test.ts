import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { firstOccurrences } from "./firstOccurrences";

describe("firstOccurrences", () => {
  test("points every text at the first position holding it", () => {
    assert.deepEqual(firstOccurrences(["b", "a", "b", "c", "a", "b"]), [0, 1, 0, 3, 1, 0]);
  });

  test("compares by code unit, so case and prefixes stay distinct", () => {
    assert.deepEqual(firstOccurrences(["a", "A", "ab", "a", ""]), [0, 1, 2, 0, 4]);
    assert.deepEqual(firstOccurrences([]), []);
  });
});
