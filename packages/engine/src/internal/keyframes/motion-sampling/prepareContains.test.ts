import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareContains } from "./prepareContains";

describe("prepareContains", () => {
  test("holds its start and not its end", () => {
    const contains = prepareContains({ start: 1, end: 2 });
    for (const [t, expected] of [
      [0.999, false],
      [1, true],
      [1.5, true],
      [2, false],
    ] as const)
      assert.equal(contains(t), expected, `at ${t}`);
    assert.equal(prepareContains({ start: 1, end: 1 })(1), false);
  });
});
