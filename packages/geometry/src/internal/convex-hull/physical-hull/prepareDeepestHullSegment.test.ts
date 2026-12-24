import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMoviePhysicalHullFaces, IAutoMovieVector3 } from "@automovie/interface";

import { buildPhysicalHullFaces } from "./buildPhysicalHullFaces";
import { prepareDeepestHullSegment } from "./prepareDeepestHullSegment";

function fibonacciSphere(count: number, radius: number): IAutoMovieVector3[] {
  const golden: number = Math.PI * (3 - Math.sqrt(5));
  return Array.from({ length: count }, (_, i): IAutoMovieVector3 => {
    const y: number = 1 - (2 * (i + 0.5)) / count;
    const r: number = Math.sqrt(Math.max(0, 1 - y * y));
    const theta: number = golden * i;
    return {
      x: radius * Math.cos(theta) * r,
      y: radius * y,
      z: radius * Math.sin(theta) * r,
    };
  });
}

describe("prepareDeepestHullSegment", () => {
  // The unit cube's six outward faces.
  const deepest = prepareDeepestHullSegment([
    { normal: { x: 1, y: 0, z: 0 }, offset: 1 },
    { normal: { x: -1, y: 0, z: 0 }, offset: 0 },
    { normal: { x: 0, y: 1, z: 0 }, offset: 1 },
    { normal: { x: 0, y: -1, z: 0 }, offset: 0 },
    { normal: { x: 0, y: 0, z: 1 }, offset: 1 },
    { normal: { x: 0, y: 0, z: -1 }, offset: 0 },
  ]);

  test("finds where a crossing segment lies deepest", () => {
    // From x = -1 to x = 3 through the centre: deepest at x = 1/2, t = 3/8.
    assert.equal(
      deepest({ x: -1, y: 0.5, z: 0.5 }, { x: 3, y: 0.5, z: 0.5 }),
      0.375,
    );
  });

  test("returns the start of a segment that only rises out of the hull", () => {
    // From the centre outward the greatest plane distance only grows.
    assert.equal(deepest({ x: 0.5, y: 0.5, z: 0.5 }, { x: 0.5, y: 0.5, z: 4 }), 0);
  });

  test("returns the end of a segment that only sinks", () => {
    assert.equal(deepest({ x: 0.5, y: 0.5, z: 4 }, { x: 0.5, y: 0.5, z: 0.5 }), 1);
  });

  test("returns null for a segment that never enters", () => {
    // y = 2 stays a whole unit outside the face y = 1.
    assert.equal(deepest({ x: -1, y: 2, z: 0.5 }, { x: 3, y: 2, z: 0.5 }), null);
  });

  test("packs flat planes lazily once and isolates shared level/slope scratch across >64 faces, small hulls and NaN", () => {
    let offsetReads: number = 0;
    const rawFaces: readonly Pick<IAutoMoviePhysicalHullFaces.IFace, "normal" | "offset">[] = [
      { normal: { x: 1, y: 0, z: 0 }, offset: 1 },
      { normal: { x: -1, y: 0, z: 0 }, offset: 0 },
      { normal: { x: 0, y: 1, z: 0 }, offset: 1 },
      { normal: { x: 0, y: -1, z: 0 }, offset: 0 },
      { normal: { x: 0, y: 0, z: 1 }, offset: 1 },
      { normal: { x: 0, y: 0, z: -1 }, offset: 0 },
    ].map((face) => ({
      normal: face.normal,
      get offset(): number {
        offsetReads++;
        return face.offset;
      },
    }));

    const tracked = prepareDeepestHullSegment(rawFaces);
    // Lazy preparation: zero reads before first query.
    assert.equal(offsetReads, 0);
    const first: number | null = tracked(
      { x: -1, y: 0.5, z: 0.5 },
      { x: 3, y: 0.5, z: 0.5 },
    );
    assert.equal(offsetReads, 6);
    assert.equal(first, 0.375);

    // Grow sharedLevel/sharedSlope past initial 64 capacity with a >64-face hull.
    const largeHull = buildPhysicalHullFaces(fibonacciSphere(50, 1));
    assert.ok(largeHull.faces.length > 64);
    const largeDeepest = prepareDeepestHullSegment(largeHull.faces);
    const largeThrough: number | null = largeDeepest(
      { x: -2, y: 0, z: 0 },
      { x: 2, y: 0, z: 0 },
    );
    // The greatest plane height along the segment is least at an end or where two planes are level.
    const lines: readonly (readonly [number, number])[] = largeHull.faces.map(({ normal, offset }) => [-2 * normal.x - offset, 4 * normal.x]);
    const height = (t: number): number => lines.reduce((most, [start, slope]) => Math.max(most, start + slope * t), -Infinity);
    let least: number = Math.min(height(0), height(1));
    for (const [start, slope] of lines)
      for (const [other, rate] of lines) {
        const t: number = (other - start) / (slope - rate);
        if (t > 0 && t < 1) least = Math.min(least, height(t));
      }
    assert.ok(largeThrough !== null && height(largeThrough) - least <= 64 * Number.EPSILON);

    // Feed extreme and NaN segments into both readers.
    largeDeepest({ x: Number.NaN, y: 1e100, z: 0 }, { x: 0, y: -1e100, z: Number.NaN });
    tracked({ x: Number.NaN, y: 0, z: 0 }, { x: 1, y: Number.NaN, z: 0 });

    // Subsequent queries remain bit-exact and do not re-read face offsets.
    assert.ok(
      Object.is(
        tracked({ x: -1, y: 0.5, z: 0.5 }, { x: 3, y: 0.5, z: 0.5 }),
        first,
      ),
    );
    assert.ok(
      Object.is(
        largeDeepest({ x: -2, y: 0, z: 0 }, { x: 2, y: 0, z: 0 }),
        largeThrough,
      ),
    );
    assert.equal(tracked({ x: -1, y: 2, z: 0.5 }, { x: 3, y: 2, z: 0.5 }), null);
    assert.equal(offsetReads, 6);
  });
});
