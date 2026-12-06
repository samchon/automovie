import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { normalizedDerivative } from "./normalizedDerivative";

describe("normalizedDerivative", () => {
  test("matches a finite difference of v / |v|", () => {
    const v = (t: number) => ({ x: 1 + t, y: 2 - 3 * t, z: 0.5 + t * t });
    const at = 0.3;
    const point = v(at);
    const length: number = Math.hypot(point.x, point.y, point.z);
    const unit = { x: point.x / length, y: point.y / length, z: point.z / length };
    const derivative = { x: 1, y: -3, z: 2 * at };
    const got = normalizedDerivative(unit, derivative, length);
    const h: number = 1e-6;
    const ahead = v(at + h);
    const behind = v(at - h);
    const la: number = Math.hypot(ahead.x, ahead.y, ahead.z);
    const lb: number = Math.hypot(behind.x, behind.y, behind.z);
    for (const key of ["x", "y", "z"] as const)
      assert.ok(nclose(got[key], (ahead[key] / la - behind[key] / lb) / (2 * h), 1e-8), key);
  });

  test("vanishes for a derivative along the unit direction", () => {
    assert.deepEqual(normalizedDerivative({ x: 0, y: 1, z: 0 }, { x: 0, y: 5, z: 0 }, 2), { x: 0, y: 0, z: 0 });
  });
});
