import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { axialFrame } from "./axialFrame";

describe("axialFrame", () => {
  test("places an unturned frame on the local Z axis", () => {
    assert.deepEqual(axialFrame(0.4), {
      position: { x: 0, y: 0, z: 0.4 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    });
  });

  test("returns a fresh rotation per station", () => {
    const a = axialFrame(1);
    const b = axialFrame(1);
    assert.notEqual(a.rotation, b.rotation);
  });
});
