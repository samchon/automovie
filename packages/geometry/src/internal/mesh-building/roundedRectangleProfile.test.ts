import type { IAutoMovieVector2 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { countArrayElements } from "../test/countArrayElements";
import { roundedRectangleProfile } from "./roundedRectangleProfile";

test("a corner of any size keeps its chords within the stated deviation and wastes none", (): void => {
  for (const radius of [0.01, 1, 40])
    for (const share of [0.2, 0.01, 0.0001]) {
      const deviation: number = radius * share;
      const ring: IAutoMovieVector2[] = roundedRectangleProfile({ width: 4 * radius, height: 4 * radius, radius, deviation });
      const chords: number = ring.length / 4 - 1;
      const deep = (count: number): number => radius * (1 - Math.cos(Math.PI / (4 * count)));
      let worst: number = 0;
      for (const [i, a] of ring.entries()) {
        const b: IAutoMovieVector2 = ring[(i + 1) % ring.length]!;
        const x: number = Math.abs(a.x + b.x) / 2 - radius;
        const y: number = Math.abs(a.y + b.y) / 2 - radius;
        if (x > 0 && y > 0) worst = Math.max(worst, radius - Math.hypot(x, y));
      }
      assert.ok(worst > 0 && worst <= deviation * (1 + 1e-9), `${radius} ${share}: ${worst}`);
      assert.ok(chords === 1 || deep(chords - 1) > deviation, `${radius} ${share}: ${chords}`);
    }
});

test("a collapsed straight side has just one tangent point at each pole", (): void => {
  for (const [width, height, sides] of [[2, 2, 0], [4, 2, 2], [2, 4, 2], [4, 4, 4]] as const) {
    const ring: IAutoMovieVector2[] = roundedRectangleProfile({ width, height, radius: 1, deviation: 0.1 });
    // A corner of 90 degrees within a tenth of its radius takes two chords.
    assert.equal(ring.length, 8 + sides);
    assert.equal(new Set(ring.map(({ x, y }) => `${x},${y}`)).size, ring.length);
    for (const { x, y } of ring) {
      const dx: number = Math.abs(x) - (width / 2 - 1);
      const dy: number = Math.abs(y) - (height / 2 - 1);
      assert.ok(Math.abs(Math.hypot(dx, dy) - 1) <= 1e-14);
    }
  }
});

test("a sharp rectangle retains four corners and rejects invalid dimensions", (): void => {
  const input = { width: 4, height: 2, radius: 0, deviation: 0.001 };
  assert.deepEqual(roundedRectangleProfile(input), [
    { x: 2, y: 1 }, { x: -2, y: 1 }, { x: -2, y: -1 }, { x: 2, y: -1 },
  ]);
  for (const radius of [-1, 2])
    assert.throws(() => roundedRectangleProfile({ ...input, radius }), /corner radius/);
  for (const width of [0, -1])
    assert.throws(() => roundedRectangleProfile({ ...input, width }), /half-width/);
  for (const deviation of [0, -1])
    assert.throws(() => roundedRectangleProfile({ ...input, deviation }), /corner deviation/);
});

test("takes as many chords as a program holds", (): void => {
  const input = { width: 4, height: 4, radius: 1 };
  assert.ok(roundedRectangleProfile({ ...input, deviation: 1e-8 }).length > 4 * 5_000);
  assert.throws(() => roundedRectangleProfile({ ...input, deviation: 1e-15 }), /a program holds 4294967296/);
});

test("checks adjacent chord separation directly without allocating weldPoints typed arrays", (): void => {
  let ring: IAutoMovieVector2[] = [];
  const elements: number = countArrayElements(() => {
    ring = roundedRectangleProfile({ width: 4, height: 4, radius: 1, deviation: 1e-4 });
  });
  assert.ok(ring.length > 100);
  assert.equal(elements, 0, `expected 0 typed-array elements without weldPoints, got ${elements}`);
});
