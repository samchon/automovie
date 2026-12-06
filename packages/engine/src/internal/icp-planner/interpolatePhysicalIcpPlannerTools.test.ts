import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { interpolatePhysicalIcpPlannerTools } from "./interpolatePhysicalIcpPlannerTools";

describe("interpolatePhysicalIcpPlannerTools", () => {
  const a = { x: 1, z: -2 };
  const b = { x: 5, z: 6 };

  test("returns each end at ratios zero and one", () => {
    assert.deepEqual(interpolatePhysicalIcpPlannerTools(a, b, 0), a);
    assert.deepEqual(interpolatePhysicalIcpPlannerTools(a, b, 1), b);
  });

  test("moves linearly between and beyond the ends", () => {
    // (1 - r) a + r b: r = 0.25 gives (2, 0); r = 2 gives (9, 14).
    assert.deepEqual(interpolatePhysicalIcpPlannerTools(a, b, 0.25), { x: 2, z: 0 });
    assert.deepEqual(interpolatePhysicalIcpPlannerTools(a, b, 2), { x: 9, z: 14 });
  });
});
