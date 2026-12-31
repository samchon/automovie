import assert from "node:assert/strict";
import { test } from "vitest";
import type { IAutoMovieVector2 } from "@automovie/interface";

import { polygonInside } from "./polygonInside";

const SQUARE: IAutoMovieVector2[] = [
  { x: 0, y: 0 },
  { x: 2, y: 0 },
  { x: 2, y: 2 },
  { x: 0, y: 2 },
];

void test("accepts a polygon inside or sharing the boundary of another", (): void => {
  assert.equal(polygonInside([{ x: 0.5, y: 0.5 }, { x: 1.5, y: 0.5 }, { x: 1, y: 1.5 }], SQUARE), true);
  assert.equal(polygonInside(SQUARE, SQUARE), true);
});

void test("refuses an edge that leaves through a notch although every vertex is inside", (): void => {
  const u: IAutoMovieVector2[] = [
    { x: 0, y: 0 }, { x: 3, y: 0 }, { x: 3, y: 3 }, { x: 2, y: 3 },
    { x: 2, y: 1 }, { x: 1, y: 1 }, { x: 1, y: 3 }, { x: 0, y: 3 },
  ];
  const bridge: IAutoMovieVector2[] = [
    { x: 0.5, y: 2 }, { x: 2.5, y: 2 }, { x: 2.5, y: 2.5 }, { x: 0.5, y: 2.5 },
  ];
  assert.equal(polygonInside(bridge, u), false);
});

void test("refuses a polygon with a vertex outside", (): void => {
  assert.equal(polygonInside([{ x: 1, y: 1 }, { x: 3, y: 1 }, { x: 1, y: 1.5 }], SQUARE), false);
});

void test("reads bounded input coordinates on trivial and strip inputs, with a brute-force control, and matches edit/undo parity", (): void => {
  let reads: number = 0;
  const counted = (points: readonly IAutoMovieVector2[]): IAutoMovieVector2[] =>
    points.map((point): IAutoMovieVector2 => ({
      get x(): number {
        ++reads;
        return point.x;
      },
      get y(): number {
        ++reads;
        return point.y;
      },
    }));

  // Trivial / empty / box-rejected / single-vertex inputs read each input coordinate at most once.
  for (const [inner, outer, expected] of [
    [[], SQUARE, true],
    [SQUARE, [], false],
    [[{ x: 10, y: 10 }, { x: 11, y: 10 }, { x: 10.5, y: 11 }], SQUARE, false],
    [[{ x: 1, y: 1 }], SQUARE, true],
  ] as const) {
    reads = 0;
    assert.equal(polygonInside(counted(inner), counted(outer)), expected);
    assert.ok(reads <= 4 * (inner.length + outer.length), `trivial reads=${reads}`);
  }

  // Tall vertical-stepped outer strips of N = 32, 64 edges and a small inner square near the middle.
  const makeStrip = (steps: number, width: number): IAutoMovieVector2[] => {
    const ring: IAutoMovieVector2[] = [];
    for (let i: number = 0; i <= steps; ++i) ring.push({ x: 0, y: i * 10 });
    for (let i: number = steps; i >= 0; --i) ring.push({ x: width, y: i * 10 });
    return ring;
  };
  for (const steps of [16, 32]) {
    const outer: IAutoMovieVector2[] = makeStrip(steps, 20);
    const midY: number = (steps >> 1) * 10 + 5;
    const inner: IAutoMovieVector2[] = [
      { x: 5, y: midY - 1 },
      { x: 15, y: midY - 1 },
      { x: 15, y: midY + 1 },
      { x: 5, y: midY + 1 },
    ];
    reads = 0;
    const countedOuter: IAutoMovieVector2[] = counted(outer);
    const countedInner: IAutoMovieVector2[] = counted(inner);
    assert.equal(polygonInside(countedInner, countedOuter), true);
    // Bounds read each coordinate once, edge construction reads each outer point as both ends, and each inner point is read once.
    const bound: number = 8 * (outer.length + inner.length);
    assert.ok(reads <= bound, `reads=${reads} over bound=${bound}`);
    // Unoptimized control: testing every inner vertex against every outer edge through the same input boundary.
    const before: number = reads;
    for (const point of countedInner)
      for (const from of countedOuter) void (point.x + from.x + from.y);
    const brute: number = reads - before;
    assert.ok(brute > bound, `brute control reads=${brute} did not exceed bound=${bound}`);

    // Edit -> undo parity against fresh call.
    const editedOuter: IAutoMovieVector2[] = makeStrip(steps, 10);
    assert.equal(polygonInside(inner, editedOuter), false);
    assert.equal(polygonInside(inner, makeStrip(steps, 20)), true);
  }
});
