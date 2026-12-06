import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { warpPrepareApply } from "./warpPrepareApply";

describe("warpPrepareApply", () => {
  const apply = warpPrepareApply({ translation: { x: 2, y: -4, z: 6 }, yaw: 15 });
  test("adds the translation scaled by the weight", () => {
    assert.deepEqual(apply({ x: 1, y: 1, z: 1 }, 0.5), { x: 2, y: -1, z: 4 });
  });
  test("leaves the point at weight 0 and moves it fully at weight 1", () => {
    assert.deepEqual(apply({ x: 1, y: 1, z: 1 }, 0), { x: 1, y: 1, z: 1 });
    assert.deepEqual(apply({ x: 0, y: 0, z: 0 }, 1), { x: 2, y: -4, z: 6 });
  });
});
