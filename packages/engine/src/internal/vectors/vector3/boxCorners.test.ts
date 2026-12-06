import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { boxCorners } from "./boxCorners";

describe("boxCorners", () => {
  test("lists the eight corners with z fastest and x slowest", () => {
    assert.deepStrictEqual(boxCorners({ x: 0, y: 1, z: 2 }, { x: 3, y: 4, z: 5 }), [
      { x: 0, y: 1, z: 2 },
      { x: 0, y: 1, z: 5 },
      { x: 0, y: 4, z: 2 },
      { x: 0, y: 4, z: 5 },
      { x: 3, y: 1, z: 2 },
      { x: 3, y: 1, z: 5 },
      { x: 3, y: 4, z: 2 },
      { x: 3, y: 4, z: 5 },
    ]);
  });
});
