import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { humanFrameForward } from "./humanFrameForward";

describe("humanFrameForward", () => {
  test("faces (sin yaw, 0, cos yaw) along the floor", () => {
    for (const yaw of [0, 30, 90, -135, 180, 405]) {
      const forward = humanFrameForward(yaw);
      const r: number = (yaw * Math.PI) / 180;
      assert.ok(Math.abs(forward.x - Math.sin(r)) <= 1e-15, `${yaw}`);
      assert.equal(forward.y, 0);
      assert.ok(Math.abs(forward.z - Math.cos(r)) <= 1e-15, `${yaw}`);
    }
  });
});
