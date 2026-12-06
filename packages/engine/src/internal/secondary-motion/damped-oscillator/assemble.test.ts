import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { assemble } from "./assemble";

describe("assemble", () => {
  test("gathers each axis's value and rate into the two vectors", () => {
    assert.deepEqual(assemble([1, 2], [3, 4], [5, 6]), {
      value: { x: 1, y: 3, z: 5 },
      rate: { x: 2, y: 4, z: 6 },
    });
  });
});
