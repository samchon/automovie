import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareShortestArcFrom } from "./prepareShortestArcFrom";

describe("prepareShortestArcFrom", () => {
  test("normalizes both directions before turning", () => {
    // (2, 0, 0) onto (0, 3, 0) is a quarter turn about +Z.
    const q = prepareShortestArcFrom({ x: 2, y: 0, z: 0 })({ x: 0, y: 3, z: 0 });
    assert.equal(q.x, 0);
    assert.equal(q.y, 0);
    assert.ok(Math.abs(q.z - Math.SQRT1_2) <= 2e-16, `${q.z}`);
    assert.ok(Math.abs(q.w - Math.SQRT1_2) <= 2e-16, `${q.w}`);
  });

  test("returns the identity for a scaled copy of the source", () => {
    assert.deepEqual(prepareShortestArcFrom({ x: 0, y: 0, z: 4 })({ x: 0, y: 0, z: 0.5 }), {
      x: 0,
      y: 0,
      z: 0,
      w: 1,
    });
  });
});
