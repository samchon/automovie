import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareFirstAtOrAfter } from "./prepareFirstAtOrAfter";

describe("prepareFirstAtOrAfter", () => {
  test("selects the first of equal keys, as Godot's lower-bound bisect", () => {
    const keys: readonly number[] = [0, 1, 1, 1, 2];
    const read = prepareFirstAtOrAfter(keys.length, (index) => keys[index]!);
    for (const [t, index] of [
      [-1, 0],
      [0, 0],
      [0.5, 1],
      [1, 1],
      [1.5, 4],
      [2, 4],
      [3, 5],
    ] as const)
      assert.equal(read(t), index, `at ${t}`);
  });

  test("answers the length for no keys without reading one", () => {
    const read = prepareFirstAtOrAfter(0, () => assert.fail("no key exists"));
    assert.equal(read(0), 0);
  });
});
