import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareBoxed } from "./prepareBoxed";

describe("prepareBoxed", () => {
  test("holds an angle within its range", () => {
    const boxed = prepareBoxed({ min: -20, max: 45 });
    assert.deepEqual([boxed(-90), boxed(-20), boxed(10), boxed(45), boxed(90)], [-20, -20, 10, 45, 45]);
  });

  test("reads every angle as zero without a range", () => {
    const boxed = prepareBoxed(null);
    assert.deepEqual([boxed(-90), boxed(30)], [0, 0]);
  });
});
