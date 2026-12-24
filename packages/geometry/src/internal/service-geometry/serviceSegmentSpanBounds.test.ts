import assert from "node:assert/strict";
import { test } from "vitest";
import type { IAutoMovieServiceSegment } from "@automovie/interface";


import { serviceSegmentSpanBounds } from "./serviceSegmentSpanBounds";

void test("encloses each stretch of a duct by its own section and its mitred corner", (): void => {
  const corners: readonly (readonly [number, number])[] = [[-0.5, -0.25], [0.5, -0.25], [0.5, 0.25], [-0.5, 0.25]];
  const spans = serviceSegmentSpanBounds({
    id: "duct", system: "air", from: "a", to: "b", section: 0.4, penetrations: [],
    profile: { outline: corners.map(([x, y]) => ({ x, y })) },
    route: [{ x: 0, y: 0, z: 0 }, { x: 4, y: 0, z: 0 }, { x: 4, y: 0, z: 4 }],
  });
  // One metre wide on the level, half a metre high, and both stretches reach the outer edge of the corner.
  const expected: readonly (readonly [readonly number[], readonly number[]])[] = [
    [[0, -0.25, -0.5], [4.5, 0.25, 0.5]], [[3.5, -0.25, -0.5], [4.5, 0.25, 4]],
  ];
  assert.equal(spans.length, 2);
  for (const [i, [min, max]] of expected.entries()) for (const [k, axis] of (["x", "y", "z"] as const).entries()) {
    assert.ok(Math.abs(spans[i]!.min[axis] - min[k]!) < 1e-12, `${i} ${axis}`);
    assert.ok(Math.abs(spans[i]!.max[axis] - max[k]!) < 1e-12, `${i} ${axis}`);
  }
});

void test("encloses each span on its own, padded by the radius, in route order", (): void => {
  const segment = {
    radius: 1,
    route: [
      { x: 0, y: 0, z: 0 },
      { x: 4, y: 0, z: 0 },
      { x: 4, y: -2, z: 0 },
    ],
  } as IAutoMovieServiceSegment;
  assert.deepEqual(serviceSegmentSpanBounds(segment), [
    { min: { x: -1, y: -1, z: -1 }, max: { x: 5, y: 1, z: 1 } },
    { min: { x: 3, y: -3, z: -1 }, max: { x: 5, y: 1, z: 1 } },
  ]);
  assert.deepEqual(serviceSegmentSpanBounds({ radius: 1, route: [{ x: 0, y: 0, z: 0 }] } as IAutoMovieServiceSegment), []);
});
