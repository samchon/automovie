import assert from "node:assert/strict";
import { test } from "vitest";

import { tautString } from "./tautString";

test("a straight string settles once per resolution and measures every final bar", (): void => {
  const ends = [0, 1].map((x) => ({ x, y: 0, z: 0 }));
  let reads = 0;
  const fit = tautString(ends, false, 64, {
    ball: null,
    meet: (a, b, within) => {
      reads++;
      assert.equal(within, 0.125 + 1e-8);
      assert.ok(a().x < b().x);
    },
  }, 0.125, 1e-8);
  assert.equal(reads, 2 * (16 + 32 + 64));
  assert.equal(fit.depth, 0);
  assert.equal(fit.drift, 0);
  assert.deepEqual(fit.touches, Array.from({ length: 64 }, () => null));
  assert.deepEqual(fit.points, Array.from({ length: 65 }, (_, i) => ({ x: i / 64, y: 0, z: 0 })));
});

test("a level measures its string once, and a pushed string keeps every bar at one trial point", (): void => {
  const readsOf = (bars: number): number => {
    let reads: number = 0;
    // An end of an open string stays the same point through all levels.
    const end = { get x() { ++reads; return 0; }, y: 0, z: 0 };
    tautString([end, { x: 1, y: 0, z: 0 }], false, bars, { ball: null, meet: () => {} }, 0.125, 1e-8);
    return reads;
  };
  // Each further level spreads the points of the last one, measures them once and takes one round.
  const [first, second, third] = [16, 32, 64].map(readsOf) as [number, number, number];
  assert.equal(second - first, LEVEL);
  assert.equal(third - second, LEVEL);

  // A plate under a loop pushes the bars that dip into it, alike from whichever corner the loop is told.
  const corners = [0, 1, 2, 3].map((i) => ({ x: i === 0 || i === 3 ? -1 : 1, y: i < 2 ? -1 : 1, z: 0 }));
  const drawn = (shift: number) => tautString([...corners.slice(shift), ...corners.slice(0, shift)], true, 16, {
    ball: null,
    meet: (a, b, _, hear) => {
      const low = a().y < b().y ? a() : b();
      hear(low.y + 0.75, { x: 0, y: 1, z: 0 }, low);
    },
  }, 0.125, 1e-6);
  const [own, turned] = [drawn(0), drawn(2)];
  assert.ok(own.points.every(({ y }) => y >= -0.625 - 1e-6));
  for (const [i, { x, y }] of own.points.entries()) {
    const same = turned.points[(i + 8) % 16]!;
    assert.ok(Math.abs(same.x - x) < 1e-9 && Math.abs(same.y - y) < 1e-9, `${i}: ${x}, ${y} vs ${same.x}, ${same.y}`);
  }
});

/** Reads of an end while a level spreads its points, measures them once and takes its round. A second measure adds one. */
const LEVEL: number = 14;
