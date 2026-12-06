import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareNearest } from "./prepareNearest";

describe("prepareNearest", () => {
  test("projects onto the segment and clamps to its ends", () => {
    const nearest = prepareNearest({ x: 1, y: 0, z: 0 }, { x: 2, y: 0, z: 0 });
    assert.deepEqual(nearest({ x: 2, y: 5, z: -1 }), { x: 2, y: 0, z: 0 });
    assert.deepEqual(nearest({ x: -3, y: 1, z: 0 }), { x: 1, y: 0, z: 0 });
    assert.deepEqual(nearest({ x: 9, y: 0, z: 0 }), { x: 3, y: 0, z: 0 });
  });

  test("returns the start of a degenerate segment", () => {
    const from = { x: 1, y: 2, z: 3 };
    assert.deepEqual(prepareNearest(from, { x: 0, y: 0, z: 0 })({ x: 7, y: 7, z: 7 }), from);
  });
});
