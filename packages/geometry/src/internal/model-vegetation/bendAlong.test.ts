import assert from "node:assert/strict";
import { test } from "vitest";

import { cosBinary64, sinBinary64 } from "../binary64/binary64Operations";
import { bendAlong } from "./bendAlong";

test("a bend supplies the tangent of every vertex with the bent position", () => {
  for (const arc of [0, -0, 1e-13, -1, Math.PI / 2]) {
    let supplied = 0;
    for (let i = 1; i <= 10; ++i) {
      const point = { x: -1, y: i, z: 0.25 };
      const turn = arc * (point.y / 10);
      const half = sinBinary64(turn / 2);
      const sin = sinBinary64(turn);
      const cos = cosBinary64(turn);
      const value = bendAlong(point, 10, arc);
      assert.equal(value.x, point.x);
      if (!turn) {
        assert.equal(value.y, point.y);
        assert.equal(value.z, point.z);
        assert.ok(Object.is(value.sin, sin));
        assert.ok(Object.is(value.cos, cos));
        ++supplied;
      } else {
        const expectedY: number = i * (sin / turn) + sin * point.z;
        const expectedZ: number = -i * (2 * (half * half) / turn) + cos * point.z;
        const scale: number = Math.abs(i) + Math.abs(point.z);
        // Double-angle sin(turn)=2*sin(turn/2)*cos(turn/2), cos(turn)=1-2*sin^2(turn/2) stays within 4 ULP.
        assert.ok(Math.abs(value.y - expectedY) <= 4 * Number.EPSILON * scale);
        assert.ok(Math.abs(value.z - expectedZ) <= 4 * Number.EPSILON * scale);
        assert.ok(Math.abs(value.sin - sin) <= 4 * Number.EPSILON);
        assert.ok(Math.abs(value.cos - cos) <= 4 * Number.EPSILON);
        ++supplied;
      }
    }
    assert.equal(supplied, 10);
  }
});
