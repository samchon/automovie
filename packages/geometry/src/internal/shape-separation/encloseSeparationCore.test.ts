import assert from "node:assert/strict";
import { test } from "vitest";

import { powerOfTwo } from "../binary64/binary64Operations/powerOfTwo";
import { encloseSeparationCore } from "./encloseSeparationCore";

test("encloseSeparationCore reads the offsets once for all candidate directions", () => {
  const edges = new Float64Array(45);
  edges[4] = 1;
  edges[18] = 1;
  edges[34] = -1;
  for (const unit of [powerOfTwo(-320), 1, powerOfTwo(320)]) {
    const points = Float64Array.of(-3, -1, 0, -3, 1, 0, 3, 1, 0, 3, -1, 0).map((n) => n * unit);
    let reads = 0;
    const offsets = new Proxy(points, {
      get(target, key) {
        if (typeof key === "string" && /^\d+$/.test(key)) ++reads;
        return Reflect.get(target, key);
      },
    });
    const centre = Float64Array.of(10 * unit, 4 * unit, 0);
    const capsule = encloseSeparationCore(offsets, centre, edges, Math.sqrt(10) * unit);
    assert.deepEqual(capsule, Float64Array.of(7, 4, 0, 13, 4, 0, 1).map((n) => n * unit));
    assert.equal(reads, points.length);
  }
});

test("encloseSeparationCore handles round ends, tied directions and absent edges", () => {
  const centre = new Float64Array(3);
  const points = Float64Array.of(-4, 0, 0, 4, 0, 0, 0, 1, 0, 0, -1, 0);
  const edges = new Float64Array(30);
  edges[3] = 1;
  edges[18] = -1;
  assert.deepEqual(encloseSeparationCore(points, centre, edges, 4), Float64Array.of(-3, 0, 0, 3, 0, 0, 1));
  assert.deepEqual(encloseSeparationCore(points, centre, new Float64Array(), 4), Float64Array.of(0, 0, 0, 0, 0, 0, 4));
});
