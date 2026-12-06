import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { midPhysicalIcpPlannerToolsFeet } from "./midPhysicalIcpPlannerToolsFeet";

describe("midPhysicalIcpPlannerToolsFeet", () => {
  const fallback = { origin: { x: 9, z: 9 }, forward: { x: 1, z: 0 } };

  test("centres between the feet, facing away from the right-to-left line", () => {
    // Left at +x, right at -x: forward is +z, since left is +x when forward is +z.
    const mid = midPhysicalIcpPlannerToolsFeet(
      { origin: { x: 0.1, z: 1 }, forward: { x: 0, z: 1 } },
      { origin: { x: -0.1, z: 1 }, forward: { x: 0, z: 1 } },
      fallback,
    );
    assert.deepEqual(mid, { origin: { x: 0, z: 1 }, forward: { x: 0, z: 1 } });
  });

  test("normalizes the forward direction", () => {
    const mid = midPhysicalIcpPlannerToolsFeet(
      { origin: { x: 0, z: 0 }, forward: { x: 0, z: 1 } },
      { origin: { x: -3, z: 4 }, forward: { x: 0, z: 1 } },
      fallback,
    );
    assert.ok(Math.abs(mid.forward.x - 0.8) < 1e-12 && Math.abs(mid.forward.z - 0.6) < 1e-12);
  });

  test("keeps the fallback forward for coincident feet", () => {
    const foot = { origin: { x: 2, z: 2 }, forward: { x: 0, z: 1 } };
    assert.deepEqual(midPhysicalIcpPlannerToolsFeet(foot, foot, fallback), {
      origin: { x: 2, z: 2 },
      forward: { x: 1, z: 0 },
    });
  });
});
