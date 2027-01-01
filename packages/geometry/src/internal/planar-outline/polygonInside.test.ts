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

void test("skips interval-tree builds on trivial/box-rejected inputs, prunes subquadratically on n=32,64 strips, and matches edit/undo parity", (): void => {
  let builds: number = 0;
  let visits: number = 0;
  let edgeTests: number = 0;
  const obs = {
    onBuild: (): void => {
      ++builds;
    },
    onVisit: (): void => {
      ++visits;
    },
    onEdgeTest: (): void => {
      ++edgeTests;
    },
  };

  // Trivial / empty / box-rejected / single-vertex inputs build 0 interval trees.
  assert.equal(polygonInside([], SQUARE, obs), true);
  assert.equal(polygonInside(SQUARE, [], obs), false);
  assert.equal(
    polygonInside([{ x: 10, y: 10 }, { x: 11, y: 10 }, { x: 10.5, y: 11 }], SQUARE, obs),
    false,
  );
  assert.equal(polygonInside([{ x: 1, y: 1 }], SQUARE, obs), true);
  assert.equal(builds, 0);

  // Build tall vertical-stepped outer strips of N = 32, 64 edges and probe a small inner square near the middle.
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
    builds = 0;
    visits = 0;
    edgeTests = 0;
    assert.equal(polygonInside(inner, outer, obs), true);
    assert.equal(builds, 1);
    const totalEdges: number = outer.length;
    const naivePairs: number = inner.length * totalEdges * 2;
    assert.ok(visits < naivePairs / 2, `visits=${visits} vs naive=${naivePairs}`);
    assert.ok(edgeTests <= inner.length * 8, `edgeTests=${edgeTests} on ${totalEdges} edges`);

    // Edit -> undo parity against fresh call.
    const editedOuter: IAutoMovieVector2[] = makeStrip(steps, 10);
    assert.equal(polygonInside(inner, editedOuter), false);
    assert.equal(polygonInside(inner, makeStrip(steps, 20)), true);
  }
});
