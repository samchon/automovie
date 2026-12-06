import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { heading } from "./heading";
import { yaw } from "./yaw";

describe("yaw", () => {
  test("builds the half-angle quaternion about +Y", () => {
    const q = yaw(Math.PI / 2);
    assert.equal(q.x, 0);
    assert.equal(q.z, 0);
    assert.ok(Math.abs(q.y - Math.SQRT1_2) < 1e-15 && Math.abs(q.w - Math.SQRT1_2) < 1e-15);
  });

  test("round-trips through the heading it carries forward to", () => {
    for (const radians of [-2.5, -0.4, 0, 1.1, 3]) assert.ok(Math.abs(heading(yaw(radians)) - radians) < 1e-15);
  });
});
