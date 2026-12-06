import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { straightSegment } from "./straightSegment";

describe("straightSegment", () => {
  test("runs linearly from b at u = 0 to c at u = 1", () => {
    const { x, y, z } = straightSegment({ x: 1, y: 2, z: 3 }, { x: 4, y: 0, z: 3 });
    assert.deepEqual(x, [1, 3, 0, 0]);
    assert.deepEqual(y, [2, -2, 0, 0]);
    assert.deepEqual(z, [3, 0, 0, 0]);
  });
});
