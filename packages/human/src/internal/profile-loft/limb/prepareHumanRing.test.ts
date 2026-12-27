import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { meetHumanRing } from "./meetHumanRing";
import { prepareHumanRing } from "./prepareHumanRing";

test.each([16, 32])("a sweep visits a linear number of vertices on %s chords", (n): void => {
  const centre: AutoMovieVector3Tuple = [3, 80, 2];
  const points = Array.from({ length: n }, (_, i) => {
    const turn: number = 2 * Math.PI * i / n;
    return [-10 * AutoMovieGeometryMath.cos(turn), 15 * AutoMovieGeometryMath.sin(turn)] as const;
  });
  let reads: number = 0;
  const ring = points.map(([x, z]) => [x, z] as const);
  for (const [i, point] of points.entries()) Object.defineProperty(ring, i, { get: () => { ++reads; return point; } });
  const meet = prepareHumanRing(ring, centre);
  for (let i: number = 0; i < n; ++i) {
    const turn: number = 360 * i / n;
    assert.deepEqual(meet(turn), meetHumanRing(points, centre, turn));
  }
  assert.ok(reads <= 6 * n);
  const first: number = reads;
  const tape = Array.from({ length: 42 }, (_, i) => 360 * i / 42).filter((turn) => turn % 1 !== 0);
  for (const turn of tape) assert.deepEqual(meet(turn), meetHumanRing(points, centre, turn));
  assert.ok(reads - first <= 2 * (n + tape.length));
  assert.deepEqual(meet(3.25), meetHumanRing(points, centre, 3.25));
});

test("a flat ray, a repeated vertex and the reverse winding retain the farthest crossing", (): void => {
  const ring = [[-4, -1], [-4, 0], [-3, 0], [-3, 0], [-2, 1], [3, 0]] as const;
  for (const points of [ring, [...ring].reverse()]) {
    const meet = prepareHumanRing(points, [0, 2, 0]);
    for (const turn of [0, 1, 180, 315, 359, 360]) assert.deepEqual(meet(turn), meetHumanRing(points, [0, 2, 0], turn));
  }
});

test("an offset origin, exact vertex and re-entry preserve the outermost hit", (): void => {
  const square = [[-1, 0], [-1, 1], [1, 1], [1, -1], [-1, -1]] as const;
  for (const points of [square, [...square].reverse(), [...square.slice(2), ...square.slice(0, 2)]]) {
    const hit = prepareHumanRing(points, [0.5, 1, 0]);
    for (const turn of [0, 0, 180, 359, 0, 0.25, 360, -1]) {
      const point = hit(turn);
      assert.deepEqual(point, meetHumanRing(points, [0.5, 1, 0], turn));
      if (turn === 0 || turn === 180) assert.equal(point[0], turn === 0 ? -1 : 1);
    }
  }
  const bent = [[0, 0], [4, 0], [4, 4], [3, 4], [3, 1], [1, 1], [1, 4], [0, 4]] as const;
  const hit = prepareHumanRing(bent, [0.5, 1, 2]);
  assert.equal(hit(180)[0], 4);
});
