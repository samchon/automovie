import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { toTuple } from "./toTuple";

describe("toTuple", () => {
  test("lists x, y and z", () => {
    assert.deepStrictEqual(toTuple({ x: 1, y: -0, z: 3 }), [1, -0, 3]);
  });
});
