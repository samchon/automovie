import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { clone } from "./clone";

describe("clone", () => {
  test("copies only the first three components into a fresh triple", () => {
    const source: number[] = [1, -0, 3, 9];
    const copy = clone(source);
    assert.deepEqual(copy, [1, -0, 3]);
    assert.ok(Object.is(copy[1], -0));
    assert.notEqual(copy, source);
  });
});
