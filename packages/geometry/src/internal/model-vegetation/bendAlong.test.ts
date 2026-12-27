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
      assert.equal(value.y, turn ? i * (sin / turn) + sin * point.z : point.y);
      assert.equal(value.z, turn ? -i * (2 * (half * half) / turn) + cos * point.z : point.z);
      if ("sin" in value && "cos" in value) {
        assert.ok(Object.is(value.sin, sin));
        assert.ok(Object.is(value.cos, cos));
        ++supplied;
      }
    }
    assert.equal(supplied, 10);
  }
});
