import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareHumanFrameFixedPoint } from "./prepareHumanFrameFixedPoint";

test("turns the local point by the heading about up and adds each origin", () => {
  // A quarter turn about +Y carries +Z to +X and +X to −Z.
  const at = prepareHumanFrameFixedPoint(90, { x: 1, y: 2, z: 3 });
  const p = at({ x: 10, y: 0, z: -5 });
  assert.ok(Math.abs(p.x - 13) <= 1e-12);
  assert.equal(p.y, 2);
  assert.ok(Math.abs(p.z - -6) <= 1e-12);
});

test("keeps the local point's length from its origin at any heading", () => {
  for (const yaw of [0, 37, -120, 270]) {
    const p = prepareHumanFrameFixedPoint(yaw, { x: 0.3, y: -0.4, z: 1.2 })({ x: 1, y: 1, z: 1 });
    assert.ok(Math.abs(Math.hypot(p.x - 1, p.y - 1, p.z - 1) - 1.3) <= 1e-12);
  }
});
