import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { addXpbdMatrix3 } from "./addXpbdMatrix3";

describe("addXpbdMatrix3", () => {
  test("adds two row-major matrices entry by entry into a new array", () => {
    const a = [1, 2, 3, 4, 5, 6, 7, 8, 9];
    const b = [9, 8, 7, 6, 5, 4, 3, 2, 1];
    const sum = addXpbdMatrix3(a, b);
    assert.deepEqual(sum, [10, 10, 10, 10, 10, 10, 10, 10, 10]);
    assert.deepEqual(a, [1, 2, 3, 4, 5, 6, 7, 8, 9]);
  });
});
