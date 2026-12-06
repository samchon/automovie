import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { add } from "./add";

describe("add", () => {
  test("adds component by component into a fresh vector", () => {
    const a = { x: 1, y: -2, z: 0.5 };
    const sum = add(a, { x: 3, y: 2, z: -0.25 });
    assert.deepStrictEqual(sum, { x: 4, y: 0, z: 0.25 });
    assert.notEqual(sum, a);
  });
});
