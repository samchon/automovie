import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { placeOf } from "./placeOf";

describe("placeOf", () => {
  test("starts a member where its slot stands, facing the slot's heading", () => {
    const at = { x: 1, y: 0, z: -2 };
    assert.deepEqual(placeOf({ at, heading: 135, block: 0, rank: 1, file: 2 }), { at, yaw: 135 });
  });
});
