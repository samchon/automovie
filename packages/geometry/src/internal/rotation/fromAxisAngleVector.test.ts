import assert from "node:assert/strict";
import { test } from "vitest";
import type { IAutoMovieQuaternion } from "@automovie/interface";

import { fromAxisAngleVector } from "./fromAxisAngleVector";

test("rotation vectors preserve nested reads and unit length beyond the square range", () => {
  let nested: IAutoMovieQuaternion | undefined;
  const first = fromAxisAngleVector({
    get x(): number {
      nested = fromAxisAngleVector({ x: 0, y: Math.PI, z: 0 });
      return Math.PI;
    },
    y: 0,
    z: 0,
  });
  assert.equal(first.x, 1);
  assert.equal(nested?.y, 1);
  assert.throws(() => fromAxisAngleVector({
    x: 0, get y(): number { throw new Error("interrupted"); }, z: 0,
  }), /interrupted/);
  for (const scale of [1e-200, 1, 1e200, Number.MAX_VALUE]) {
    const q = fromAxisAngleVector({ x: scale, y: -scale, z: scale });
    assert.ok(Math.abs(q.x * q.x + q.y * q.y + q.z * q.z + q.w * q.w - 1) < 1e-14);
    assert.equal(q.x, -q.y);
    assert.equal(q.x, q.z);
  }
  assert.equal(first.x, 1);
  assert.equal(nested?.y, 1);
});
