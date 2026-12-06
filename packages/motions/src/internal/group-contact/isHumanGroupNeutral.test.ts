import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { isHumanGroupNeutral } from "./isHumanGroupNeutral";

describe("isHumanGroupNeutral", () => {
  test("reads the unturned origin as neutral with either quaternion sign", () => {
    for (const axis of [0, 1, 2] as const) {
      assert.equal(isHumanGroupNeutral({ x: 0, y: 0, z: 0, w: 1 }, axis, 0), true);
      assert.equal(isHumanGroupNeutral({ x: 0, y: 0, z: 0, w: -1 }, axis, 0), true);
    }
  });

  test("reads any turn of the origin or of the rotation vector as not neutral", () => {
    for (const axis of [0, 1, 2] as const) assert.equal(isHumanGroupNeutral({ x: 0, y: 0, z: 0, w: 1 }, axis, 1e-6), false);
    assert.equal(isHumanGroupNeutral({ x: 0, y: 0.6, z: 0, w: 0.8 }, 1, 0), false);
  });
});
