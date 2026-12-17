import type { IAutoMovieProfilePoint } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { mergeConvexPolygons } from "./mergeConvexPolygons";

/** A ring of indices that starts at its lowest one. */
function canonical(ring: readonly number[]): number[] {
  const start: number = ring.indexOf(Math.min(...ring));
  return [...ring.slice(start), ...ring.slice(0, start)];
}

test("a U is three convex pieces, as Parry's origin_outside_shape has them", () => {
  const points: IAutoMovieProfilePoint[] = [
    { x: 2, y: 2 },
    { x: 2, y: -2 },
    { x: 4, y: -2 },
    { x: 4, y: 4 },
    { x: -4, y: 4 },
    { x: -4, y: -2 },
    { x: -2, y: -2 },
    { x: -2, y: 2 },
  ];
  const pieces: number[][] = mergeConvexPolygons(
    points,
    [5, 6, 7, 4, 5, 7, 3, 4, 7, 3, 7, 0, 2, 3, 0, 2, 0, 1],
  );
  assert.deepEqual(
    pieces.map(canonical).sort((a, b): number => a[0]! - b[0]! || a[1]! - b[1]!),
    [
      [0, 1, 2, 3],
      [0, 3, 4, 7],
      [4, 5, 6, 7],
    ],
  );
});

test("a fan of one convex ring joins into that ring", () => {
  const points: IAutoMovieProfilePoint[] = Array.from({ length: 6 }, (_, k) => ({
    x: Math.cos((k * Math.PI) / 3),
    y: Math.sin((k * Math.PI) / 3),
  }));
  assert.deepEqual(
    mergeConvexPolygons(points, [0, 1, 2, 0, 2, 3, 0, 3, 4, 0, 4, 5]).map(
      canonical,
    ),
    [[0, 1, 2, 3, 4, 5]],
  );
});
