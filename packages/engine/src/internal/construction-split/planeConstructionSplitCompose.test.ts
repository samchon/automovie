import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { planeConstructionSplitCompose } from "./planeConstructionSplitCompose";

describe("planeConstructionSplitCompose", () => {
  test("scales the point to kernel units and normalizes the normal without a frame", () => {
    assert.deepEqual(planeConstructionSplitCompose({ point: [0.001, 0, 0.5], normal: [0, 0, 2] }, null), {
      point: [1, 0, 500],
      normal: [0, 0, 1],
    });
  });

  test("carries the plane into the frame", () => {
    // The frame turns x to +y and y to -x about an origin 10 mm along x.
    const frame = { origin: [10, 0, 0] as [number, number, number], x: [0, 1, 0] as [number, number, number], y: [-1, 0, 0] as [number, number, number], z: [0, 0, 1] as [number, number, number] };
    assert.deepEqual(planeConstructionSplitCompose({ point: [0.002, 0.003, 0], normal: [1, 0, 0] }, frame), {
      point: [7, 2, 0],
      normal: [0, 1, 0],
    });
  });

  test("reads null for a vanished normal", () => {
    assert.equal(planeConstructionSplitCompose({ point: [0, 0, 0], normal: [0, 0, 0] }, null), null);
  });
});
