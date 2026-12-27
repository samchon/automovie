import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { secondKind } from "../special-functions/ellipticIntegrals/secondKind";
import { ellipseAxes } from "./ellipseAxes";

function quarterOf(x: number, y: number): number {
  const major: number = Math.max(x, y);
  const ratio: number = Math.min(x, y) / major;
  return major * secondKind(1 - ratio * ratio);
}

function bisectY(x: number, quarter: number): number {
  let low: number = 0;
  let high: number = quarter;
  for (;;) {
    const y: number = low + (high - low) / 2;
    if (y === low || y === high) return high;
    const value: number = quarterOf(x, y);
    if (value === quarter) return y;
    if (value < quarter) low = y;
    else high = y;
  }
}

describe("ellipseAxes", (): void => {
  test("inverts ellipse perimeter accurately from nearly flat to tall needle ellipses across scales", (): void => {
    const cases: readonly (readonly [x: number, quarterFactor: number])[] = [
      [1, 1 + 1e-14],
      [1, 1 + 1e-10],
      [1, 1 + 1e-4],
      [1, 1.2],
      [1, Math.PI / 2],
      [1, 3],
      [1, 1e4],
      [1, 1e8],
      [1, 1e160],
      [1e-100, 1.7],
      [1e200, 2.3],
      // quarter + x > 1.797e308 overflows if unscaled.
      [1e307, 1.5],
    ];
    for (const [x, factor] of cases) {
      const quarter: number = x * factor;
      const got = ellipseAxes({ radii: { x, perimeter: 4 * quarter } });
      assert.equal(got.x, x);
      assert.ok(Number.isFinite(got.y) && got.y > 0 && got.y <= quarter, `invalid y=${got.y} for x=${x}, factor=${factor}`);
      const residual: number = Math.abs(quarterOf(x, got.y) - quarter);
      assert.ok(
        residual <= 4 * Number.EPSILON * quarter,
        `residual ${residual} too large for x=${x}, factor=${factor}, y=${got.y}`,
      );
      if (factor >= 1 + 1e-4 && factor <= 1e8 && x >= 1e-100 && x <= 1e200) {
        const ref: number = bisectY(x, quarter);
        const relErr: number = Math.abs(got.y - ref) / ref;
        assert.ok(relErr <= 1e-12, `y=${got.y} vs ref=${ref} (relErr=${relErr}) at x=${x}, factor=${factor}`);
      }
    }
  });

  test("returns explicit radii unchanged and rejects non-positive or impossible dimensions", (): void => {
    const explicit = { x: 2, y: 5 };
    assert.deepEqual(ellipseAxes({ radii: explicit }), explicit);
    assert.throws(() => ellipseAxes({ radii: { x: 0, y: 1 } }), /positive X/);
    assert.throws(() => ellipseAxes({ radii: { x: 1, y: 0 } }), /positive Y/);
    assert.throws(() => ellipseAxes({ radii: { x: 2, perimeter: 8 } }), /exceed twice/);
  });
});
