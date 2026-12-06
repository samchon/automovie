import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { shortestArcBetween } from "./shortestArcBetween";

describe("shortestArcBetween", () => {
  test("turns +Y onto +Z by a quarter turn about +X", () => {
    const q = shortestArcBetween({ x: 0, y: 5, z: 0 }, { x: 0, y: 0, z: 0.25 });
    assert.ok(Math.abs(q.x - Math.SQRT1_2) <= 2e-16, `${q.x}`);
    assert.equal(q.y, 0);
    assert.equal(q.z, 0);
    assert.ok(Math.abs(q.w - Math.SQRT1_2) <= 2e-16, `${q.w}`);
  });

  test("returns the identity between equal directions", () => {
    // Doubling is exact, so both directions normalize to the same record.
    assert.deepEqual(shortestArcBetween({ x: 1, y: 1, z: 0 }, { x: 2, y: 2, z: 0 }), {
      x: 0,
      y: 0,
      z: 0,
      w: 1,
    });
  });
});
