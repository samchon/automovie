import assert from "node:assert/strict";
import { test } from "vitest";

import { furnitureOrigin } from "./furnitureOrigin";

const box = (x: number, z: number, width: number, depth: number) => ({
  min: { x, y: 0, z },
  max: { x: x + width, y: 1, z: z + depth },
});

test("furniture origin excludes covered coordinates before measuring the nearest free point", () => {
  const counts = [8, 16].map((n) => {
    const others = Array.from({ length: n }, (_, i) => box(-i - 1, -i - 1, 2 * i + 3, 2 * i + 3));
    const sqrt = Math.sqrt;
    let measures = 0;
    let fix: string;
    try {
      Math.sqrt = (x) => {
        ++measures;
        return sqrt(x);
      };
      fix = furnitureOrigin({ x: 0, y: 0, z: 0 }, box(0, 0, 1, 1), box(-40, -40, 80, 80), others);
    } finally {
      Math.sqrt = sqrt;
    }
    assert.equal(fix, "move its origin to x 0, z " + (-n - 1) + ", the nearest clear origin at this heading");
    return measures;
  });
  assert.ok(counts[0]! <= 19 && counts[1]! <= 35, JSON.stringify(counts));
});

test("furniture origin distinguishes touching walls, exact ties, blocked rooms and diagonal exits", () => {
  const room = box(-5, -5, 10, 10);
  const choose = (...others: ReturnType<typeof box>[]) =>
    furnitureOrigin({ x: 3, y: 0, z: 2 }, box(0, 0, 1, 1), room, others);
  assert.match(choose(box(1, 0, 1, 1)), /x 3, z 2,/);
  assert.match(choose(box(-1, -1, 3, 3)), /x 3, z 0,/);
  assert.match(choose(room), /no clear origin/);
  assert.match(choose(box(0, -5, 1, 10), box(-5, 0, 10, 1)), /x 2, z 1,/);
});
