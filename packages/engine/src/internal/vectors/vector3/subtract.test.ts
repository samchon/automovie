import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { subtract } from "./subtract";

describe("subtract", () => {
  test("reads the displacement from the second vector to the first", () => {
    assert.deepStrictEqual(subtract({ x: 5, y: 1, z: 0 }, { x: 2, y: 3, z: -1 }), {
      x: 3,
      y: -2,
      z: 1,
    });
  });
});
