import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { blendLocalPoints } from "./blendLocalPoints";

describe("blendLocalPoints", () => {
  test("holds each end at progress 0 and 1 and the midpoint at one half", () => {
    const from = { x: -2, z: 4 };
    const to = { x: 6, z: 0 };
    assert.deepEqual(blendLocalPoints(from, to, 0), from);
    assert.deepEqual(blendLocalPoints(from, to, 1), to);
    assert.deepEqual(blendLocalPoints(from, to, 0.5), { x: 2, z: 2 });
  });
});
