import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { add } from "./add";

describe("add", () => {
  test("adds componentwise into a fresh tuple", () => {
    const a: [number, number, number] = [1, -2, 3];
    const r = add(a, [4, 5, -6]);
    assert.deepStrictEqual(r, [5, 3, -3]);
    assert.notStrictEqual(r, a);
    assert.deepStrictEqual(a, [1, -2, 3]);
  });
});
