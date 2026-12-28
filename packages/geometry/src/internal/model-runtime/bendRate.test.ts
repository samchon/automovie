import assert from "node:assert/strict";
import { test } from "vitest";

import { bendRate } from "./bendRate";

const links = [-1, 0, 1].map((x) => ({ x, y: 0, z: 0 }));
const axis = { x: 0, y: 0, z: 1 };

test("one metre of chord travel turns a unit link by sixty degrees on either side", (): void => {
  for (const held of [0, 1] as const)
    assert.ok(Math.abs(bendRate(links, [0, 1], axis, held, 1) - 60) < 1e-9);
  // The bisector holds both links at half the hinge angle.
  assert.ok(Math.abs(bendRate(links, [0, 1], axis, { hinge: 1 }, 1) - 120) < 1e-9);
  assert.ok(Math.abs(bendRate(links, [0, -2], axis, { hinge: 1 }, 1) - 60) < 1e-9);
  // Both ends held measures only the height of the middle point.
  assert.ok(Math.abs(bendRate(links, [0, 1], axis, "both", 0.5) - 60) < 1e-9);
});

test("a far bend is reached in long steps, and none passes the first place that is far enough", (): void => {
  /** Sixteen links whose hinges turn alike, each read once for a bend that is tried. */
  const count: number = 16;
  const chain = Array.from({ length: count + 1 }, (_, i) => ({ x: i / count, y: 0, z: 0 }));
  const bend = (way: number): readonly [rate: number, tries: number] => {
    let readings: number = 0;
    const weights: number[] = chain.slice(1).map((_, i) => (i ? 1 : 0));
    Object.defineProperty(weights, count - 1, {
      get: () => {
        ++readings;
        return 1;
      },
    });
    return [bendRate(chain, weights, axis, 0, way), readings];
  };
  /** How far the end of the chain has gone, from the sum of its links. */
  const end = (rate: number): number => {
    let [x, y]: [number, number] = [-1, 0];
    for (let i: number = 0; i < count; ++i) {
      x += Math.cos((i * rate * Math.PI) / 180) / count;
      y += Math.sin((i * rate * Math.PI) / 180) / count;
    }
    return Math.hypot(x, y);
  };
  for (const way of [0.1, 0.5, 0.9]) {
    const [rate, readings] = bend(way);
    assert.ok(Math.abs(end(rate) - way) < 1e-10);
    for (let share: number = 0.05; share < 0.99; share += 0.05)
      assert.ok(end(share * rate) < way);
    // Steps of five degrees alone needed one try for each before the search began.
    assert.ok(readings <= 16, `${readings} tries for ${way} m, ${rate * (count - 1)} degrees`);
  }
});

test("refuses coincident ends, a rigid chain and an unreachable travel", (): void => {
  assert.throws(() => bendRate([links[0]!, links[1]!, links[0]!], [0, 1], axis, "both", 1), /apart/u);
  assert.throws(() => bendRate(links, [0, 0], axis, 0, 1), /one link/u);
  assert.throws(() => bendRate(links, [0, 1], axis, 0, 2 + 2 * Number.EPSILON), /too short/u);
});

test("hoists rest point offsets once instead of re-reading points on every trial", (): void => {
  const count: number = 16;
  let pointXReads: number = 0;
  const chain = Array.from({ length: count + 1 }, (_, i) => {
    const px: number = i / count;
    return {
      get x(): number {
        ++pointXReads;
        return px;
      },
      y: 0,
      z: 0,
    };
  });
  const weights: number[] = Array.from({ length: count }, (_, i) => (i ? 1 : 0));
  const rate: number = bendRate(chain, weights, axis, 0, 0.5);
  assert.ok(rate > 0);
  // Old farthest() re-read points[i] and points[anchor] on every step and Illinois evaluation (> 300 reads);
  // hoisting rest offsets once reads points[i].x <= 80 times.
  assert.ok(pointXReads <= 80, `expected <= 80 point.x reads, got ${pointXReads}`);
});
