import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { test } from "vitest";

import { additiveImpact } from "./additiveImpact";

test("thin sliding gaps avoid repeated distance queries but still catch a crossing", (): void => {
  for (const [edges, points, axis, approach] of [
    [true, [0, 0, 0, 1, 0, 0, 0.1, 0.0001, 0, 1.1, 0.0001, 0], 1, 0.0002],
    [false, [0.2, 0.2, 0.0001, 0, 0, 0, 1, 0, 0, 0, 1, 0], 2, -0.0002],
    // Coplanar paths need a separating axis in the plane.
    [false, [0.25, -0.0001, 0, 0, 0, 0, 1, 0, 0, 0, 1, 0], 1, 0.0002],
    [true, [0.25, -0.0001, 0, 0.25, -1, 0, 0, 0, 0, 1, 0, 0], 1, 0.0002],
  ] as const) {
    const moves: number[] = [1, 0, 0, edges ? 1 : 0, 0, 0, 0, 0, 0, 0, 0, 0];
    let writes: number = 0;
    const positions: Float64Array = new Proxy(Float64Array.from(points), {
      set(target: Float64Array, key: string | symbol, value: unknown): boolean {
        ++writes;
        return Reflect.set(target, key, value);
      },
    });
    assert.equal(additiveImpact(positions, Float64Array.from(moves), edges), Infinity);
    assert.equal(writes, 0);
    moves[axis] = approach;
    if (edges) moves[axis + 3] = approach;
    const time: number = impact(points, moves, edges);
    assert.ok(time > 0 && time < 0.5);
  }
});

/** Four points and the displacement of each, as additive CCD reads them. */
function impact(points: readonly number[], moves: readonly number[], edges: boolean): number {
  return additiveImpact(Float64Array.from(points), Float64Array.from(moves), edges);
}

test("a single approaching corner invalidates the initial separating plane", (): void => {
  // At t = 1/2 the point is at (1/2, 1/4, 0.0001). Half its
  // barycentric weight lies on the rising triangle corner.
  const face: number = impact(
    [0.25, 0.25, 0.0001, 0, 0, 0, 1, 0, 0, 0, 1, 0],
    [0.5, 0, 0, 0, 0, 0, 0, 0, 0.0004, 0, 0, 0], false);
  // At the same time the midpoint of the translating edge reaches
  // the horizontal edge, although its first endpoint stays below it.
  const skew: number = impact(
    [0, 0, 0.0001, 1, 0, 0.0001, 0.25, -1, 0, 0.25, 1, 0],
    [0, 0, 0, 0, 0, 0, 0.5, 0, 0, 0.5, 0, 0.0004], true);
  for (const time of [face, skew]) assert.ok(time > 0 && time < 0.5);
});

test("a straight approach stops at nine tenths of the contact for every nearest feature", (): void => {
  // Each moving element reaches its nearest feature of the fixed one at
  // time 0.5. With the other element fixed, the displacement bound equals
  // the closing speed, so the first step covers 0.9 of the distance and
  // the next falls below the tenth left: time 0.45.
  const triangle: number[] = [0, 0, 0, 1, 0, 0, 0, 1, 0];
  const still: number[] = new Array<number>(9).fill(0);
  for (const [name, point, move] of [
    ["face", [0.2, 0.2, 1], [0, 0, -2]],
    ["edge", [0.5, -1, 1], [0, 2, -2]],
    ["corner", [2, -1, 1], [-2, 2, -2]],
  ] as const)
    assert.ok(nclose(impact([...point, ...triangle], [...move, ...still], false), 0.45, 1e-12), name);
  for (const [name, edges, move] of [
    // Skew edges one unit apart.
    ["skew", [-1, 0, 1, 1, 0, 1, 0, -1, 0, 0, 1, 0], [0, 0, -2, 0, 0, -2]],
    // Parallel edges overlapping along X.
    ["parallel", [0, 0, 1, 2, 0, 1, 1, 0, 0, 3, 0, 0], [0, 0, -2, 0, 0, -2]],
    // Coplanar edges opening away from their nearest endpoints.
    ["endpoint", [-1, 0, 0, -2, -1, 0, 0, 0, 0, 1, -1, 0], [2, 0, 0, 2, 0, 0]],
  ] as const)
    assert.ok(nclose(impact(edges, [...move, ...still.slice(0, 6)], true), 0.45, 1e-12), name);
});

test("only a pair nearer than a tenth of its start by time 1 reports contact", (): void => {
  // A point drops toward a wide triangle that slides under it, so the
  // displacement bound is 2 while the gap closes at v: d(t) = 1 - v t.
  // At v = 0.88 the pair ends 0.12 apart, above the tenth; a step past time
  // 1 would have measured 0.08 and reported contact. At v = 0.95 it ends
  // 0.05 apart and reports a time before 1.
  const triangle: number[] = [-10, -10, 0, 10, -10, 0, -10, 10, 0];
  const slide: number = Math.sqrt(4 - 0.88 ** 2);
  const slower: number[] = [0, 0, -0.88, slide, 0, 0, slide, 0, 0, slide, 0, 0];
  assert.equal(impact([-2, -2, 1, ...triangle], slower, false), Infinity);
  const faster: number = Math.sqrt(4 - 0.95 ** 2);
  const time: number = impact([-2, -2, 1, ...triangle],
    [0, 0, -0.95, faster, 0, 0, faster, 0, 0, faster, 0, 0], false);
  assert.ok(time > 0.9 && time < 1 && 1 - 0.95 * time > 0.1);
});

test("separating, sliding and touching elements report no contact or contact at once", (): void => {
  const triangle: number[] = [0, 0, 0, 1, 0, 0, 0, 1, 0];
  const still: number[] = new Array<number>(9).fill(0);
  assert.equal(impact([0.2, 0.2, 1, ...triangle], [0, 0, 2, ...still], false), Infinity);
  // Level with the face, then beyond its edge: the distance never falls.
  assert.equal(impact([0.2, 0.2, 1, ...triangle], [2, 0, 0, ...still], false), Infinity);
  assert.equal(impact([0.2, 0.2, 0, ...triangle], [0, 0, 2, ...still], false), 0);
  assert.equal(impact([0, -1, 0, 0, 1, 0, -1, 0, 0, 1, 0, 0], new Array<number>(12).fill(1), true), 0);
});
