import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { prepareBounced } from "./prepareBounced";

describe("prepareBounced", () => {
  test("lifts the frame by the radius less the turned centre's height", () => {
    const bounced = prepareBounced(undefined, { radius: 0.1, centre: { x: 0, y: 0.04, z: 0 } });
    const upright = { position: { x: 3, y: 1, z: 2 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
    assert.ok(Math.abs(bounced(upright).lift - 0.06) < 1e-15);
    // Upside down about x, the centre sits 0.04 below the frame.
    const flipped = { ...upright, rotation: { x: 1, y: 0, z: 0, w: 0 } };
    assert.ok(Math.abs(bounced(flipped).lift - 0.14) < 1e-15);
  });
});
