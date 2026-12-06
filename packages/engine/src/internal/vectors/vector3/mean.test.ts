import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { mean } from "./mean";

describe("mean", () => {
  test("averages the points", () => {
    assert.deepStrictEqual(
      mean([
        { x: 0, y: 0, z: 0 },
        { x: 2, y: 4, z: -2 },
        { x: 4, y: 2, z: 2 },
        { x: 2, y: 2, z: 0 },
      ]),
      { x: 2, y: 2, z: 0 },
    );
  });
});
