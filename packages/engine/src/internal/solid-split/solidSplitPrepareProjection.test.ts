import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { solidSplitPrepareProjection } from "./solidSplitPrepareProjection";

describe("solidSplitPrepareProjection", () => {
  const origin = { x: 1, y: 2, z: 3 };
  test("drops the dominant normal axis and keeps a right-handed chart about the normal", () => {
    assert.deepEqual(solidSplitPrepareProjection({ x: 0, y: 0, z: 1 }, origin)({ x: 2, y: 4, z: 9 }), { x: 1, y: 2 });
    assert.deepEqual(solidSplitPrepareProjection({ x: 1, y: 0, z: 0 }, origin)({ x: 9, y: 3, z: 5 }), { x: 1, y: 2 });
    assert.deepEqual(solidSplitPrepareProjection({ x: 0, y: 1, z: 0 }, origin)({ x: 3, y: 9, z: 4 }), { x: 1, y: 2 });
  });

  test("mirrors the chart for a negative normal, so its winding follows the normal", () => {
    assert.deepEqual(solidSplitPrepareProjection({ x: 0, y: 0, z: -1 }, origin)({ x: 2, y: 4, z: 9 }), { x: 1, y: -2 });
  });

  test("breaks a tie toward the earlier axis", () => {
    assert.deepEqual(solidSplitPrepareProjection({ x: 1, y: 1, z: 1 }, origin)({ x: 0, y: 4, z: 6 }), { x: 2, y: 3 });
  });
});
