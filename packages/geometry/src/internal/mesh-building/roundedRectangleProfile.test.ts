import type { IAutoMovieVector2 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { roundedRectangleProfile } from "./roundedRectangleProfile";

test("a collapsed straight side has just one tangent point at each pole", (): void => {
  for (const [width, height, size] of [[2, 2, 8], [4, 2, 10], [2, 4, 10], [4, 4, 12]] as const) {
    const ring: IAutoMovieVector2[] = roundedRectangleProfile({ width, height, radius: 1, segments: 2 });
    assert.equal(ring.length, size);
    assert.equal(new Set(ring.map(({ x, y }) => `${x},${y}`)).size, size);
    for (const { x, y } of ring) {
      // These two-segment corners have one arc midpoint and two exact tangencies.
      const dx: number = Math.abs(x) - (width / 2 - 1);
      const dy: number = Math.abs(y) - (height / 2 - 1);
      assert.ok(Math.abs(Math.hypot(dx, dy) - 1) <= 1e-14);
    }
  }
});

test("a sharp rectangle retains four corners and rejects invalid dimensions", (): void => {
  const input = { width: 4, height: 2, radius: 0, segments: 1 };
  assert.deepEqual(roundedRectangleProfile(input), [
    { x: 2, y: 1 }, { x: -2, y: 1 }, { x: -2, y: -1 }, { x: 2, y: -1 },
  ]);
  for (const radius of [-1, 2])
    assert.throws(() => roundedRectangleProfile({ ...input, radius }), /corner radius/);
  for (const width of [0, -1])
    assert.throws(() => roundedRectangleProfile({ ...input, width }), /half-width/);
  for (const segments of [0, 1.5])
    assert.throws(() => roundedRectangleProfile({ ...input, segments }), /corner segments/);
});

test("takes as many segments as a program holds", (): void => {
  const input = { width: 4, height: 4, radius: 1 };
  assert.equal(roundedRectangleProfile({ ...input, segments: 5_000 }).length, 4 * 5_001);
  assert.throws(() => roundedRectangleProfile({ ...input, segments: 2 ** 23 + 1 }), /a program holds 4294967296/);
});
