import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { add } from "./add";

describe("add", () => {
  test("adds the first three components of b into a in place", () => {
    const a: number[] = [1, 2, 3];
    add(a, [10, 20, 30, 40]);
    assert.deepEqual(a, [11, 22, 33]);
  });
});
