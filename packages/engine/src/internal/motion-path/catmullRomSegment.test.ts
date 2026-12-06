import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { catmullRomSegment } from "./catmullRomSegment";

const at = (c: readonly number[], u: number): number => c[0]! + u * (c[1]! + u * (c[2]! + u * c[3]!));

describe("catmullRomSegment", () => {
  test("is straight through evenly spaced collinear points", () => {
    const { x, y, z } = catmullRomSegment({ x: 0, y: 0, z: 0 }, { x: 1, y: 2, z: 2 }, { x: 2, y: 4, z: 4 }, { x: 3, y: 6, z: 6 });
    for (const [axis, step] of [[x, 1], [y, 2], [z, 2]] as const) {
      assert.ok(Math.abs(axis[1]! - step) < 1e-15);
      assert.ok(Math.abs(axis[2]!) < 1e-15 && Math.abs(axis[3]!) < 1e-15);
    }
  });

  test("passes through its two inner points", () => {
    const b = { x: 1, y: 0, z: 0 };
    const c = { x: 2, y: 1, z: -1 };
    const cubic = catmullRomSegment({ x: 0, y: 0, z: 0 }, b, c, { x: 4, y: 0, z: 3 });
    assert.deepEqual([cubic.x[0], cubic.y[0], cubic.z[0]], [1, 0, 0]);
    assert.ok(Math.abs(at(cubic.x, 1) - 2) + Math.abs(at(cubic.y, 1) - 1) + Math.abs(at(cubic.z, 1) + 1) < 1e-14);
  });

  test("does not overshoot between unevenly spaced collinear points (Yuksel, Schaefer and Keyser 2011)", () => {
    const cubic = catmullRomSegment({ x: 0, y: 0, z: 0 }, { x: 0.1, y: 0, z: 0 }, { x: 10, y: 0, z: 0 }, { x: 10.1, y: 0, z: 0 });
    for (let k = 0; k <= 100; ++k) {
      const x: number = at(cubic.x, k / 100);
      assert.ok(x >= 0.1 - 1e-12 && x <= 10 + 1e-12);
    }
  });
});
