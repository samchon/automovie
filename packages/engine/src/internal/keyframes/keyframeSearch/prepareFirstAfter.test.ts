import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareFirstAfter } from "./prepareFirstAfter";

describe("prepareFirstAfter", () => {
  test("passes over every key equal to the time, as std::upper_bound", () => {
    const keys: readonly number[] = [0, 1, 1, 1, 2];
    const read = prepareFirstAfter(keys.length, (index) => keys[index]!);
    for (const [t, index] of [
      [-1, 0],
      [0, 1],
      [0.5, 1],
      [1, 4],
      [1.5, 4],
      [2, 5],
      [3, 5],
    ] as const)
      assert.equal(read(t), index, `at ${t}`);
  });

  test("answers the length for no keys without reading one", () => {
    const read = prepareFirstAfter(0, () => assert.fail("no key exists"));
    assert.equal(read(0), 0);
  });
});
