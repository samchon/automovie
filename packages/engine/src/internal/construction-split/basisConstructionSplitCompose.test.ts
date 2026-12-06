import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { basisConstructionSplitCompose } from "./basisConstructionSplitCompose";

describe("basisConstructionSplitCompose", () => {
  const frame = { origin: [1, 2, 3], u: [2, 0, 0], v: [0, 3, 0] };

  test("normalizes the frame's directions and copies its origin", () => {
    assert.deepEqual(basisConstructionSplitCompose(frame, 1), {
      origin: [1, 2, 3],
      x: [1, 0, 0],
      y: [0, 1, 0],
      // v x u = (0, 0, -6).
      z: [0, 0, -1],
    });
  });

  test("flips the third axis with the sign", () => {
    assert.deepEqual(basisConstructionSplitCompose(frame, -1)?.z, [-0, -0, 1]);
  });

  test("reads null for a vanished or parallel direction", () => {
    assert.equal(basisConstructionSplitCompose({ ...frame, u: [0, 0, 0] }, 1), null);
    assert.equal(basisConstructionSplitCompose({ ...frame, v: [4, 0, 0] }, 1), null);
  });
});
