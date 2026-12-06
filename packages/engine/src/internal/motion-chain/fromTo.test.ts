import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { fromTo } from "./fromTo";
import { IDENTITY } from "./IDENTITY";

describe("fromTo", () => {
  test("turns +x onto +y by a quarter turn about +z, whatever the lengths", () => {
    const q = fromTo({ x: 3, y: 0, z: 0 }, { x: 0, y: 0.5, z: 0 });
    assert.deepEqual([q.x, q.y], [0, 0]);
    assert.ok(nclose(q.z, Math.SQRT1_2, 1e-15));
    assert.ok(nclose(q.w, Math.SQRT1_2, 1e-15));
  });

  test("keeps the identity for parallel directions", () => {
    assert.equal(fromTo({ x: 0, y: 2, z: 0 }, { x: 0, y: 7, z: 0 }), IDENTITY);
  });

  test("turns opposite directions a half turn about the world axis least along them", () => {
    // +x is least along +y after the tie with z, so the axis is x × y = +z.
    const half = fromTo({ x: 1, y: 0, z: 0 }, { x: -1, y: 0, z: 0 });
    assert.deepEqual([half.x, half.y, half.z], [0, 0, 1]);
    assert.ok(Math.abs(half.w) <= 1e-16);
    // +y is least along +x, so the axis is y × x = -z.
    const q = fromTo({ x: 0, y: 1, z: 0 }, { x: 0, y: -1, z: 0 });
    assert.deepEqual([q.x, q.y, q.z], [0, 0, -1]);
  });

  test("keeps a nanoradian turn's digits", () => {
    // tan(θ) = 1e-9, so sin(θ/2) = 5e-10 to 1e-27.
    const q = fromTo({ x: 1, y: 0, z: 0 }, { x: 1, y: 1e-9, z: 0 });
    assert.ok(Math.abs(q.z - 5e-10) <= 1e-24, `${q.z}`);
  });
});
