import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { normalize } from "./normalize";

describe("normalize", () => {
  test("scales to unit length", () => {
    assert.deepStrictEqual(normalize({ x: 0, y: 0, z: -5 }), { x: 0, y: 0, z: -1 });
    // Scaling by the reciprocal length rounds within one ulp of 3/5 and 4/5.
    const unit = normalize({ x: 3, y: 0, z: 4 });
    assert.ok(Math.abs(unit.x - 0.6) <= 2 ** -52);
    assert.equal(unit.y, 0);
    assert.ok(Math.abs(unit.z - 0.8) <= 2 ** -52);
  });

  test("keeps the direction of extreme magnitudes", () => {
    assert.deepStrictEqual(normalize({ x: 0, y: 1e308, z: 0 }), { x: 0, y: 1, z: 0 });
    assert.deepStrictEqual(normalize({ x: -5e-324, y: 0, z: 0 }), {
      x: -1,
      y: 0,
      z: 0,
    });
  });

  test("returns a fresh zero for the zero vector", () => {
    const zero = { x: 0, y: 0, z: 0 };
    const normalized = normalize(zero);
    assert.deepStrictEqual(normalized, { x: 0, y: 0, z: 0 });
    assert.notEqual(normalized, zero);
  });
});
