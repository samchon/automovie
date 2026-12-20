import assert from "node:assert/strict";
import { describe, it } from "vitest";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { probeGjkExact } from "./probeGjkExact";
import { probeGjkExactCoords } from "./probeGjkExactCoords";

function pack(points: readonly IAutoMovieVector3[]): Float64Array {
  const coords: Float64Array = new Float64Array(points.length * 3);
  for (let i: number = 0, o: number = 0; i < points.length; ++i, o += 3) {
    const p: IAutoMovieVector3 = points[i]!;
    coords[o] = p.x;
    coords[o + 1] = p.y;
    coords[o + 2] = p.z;
  }
  return coords;
}

describe("probeGjkExactCoords", () => {
  it("matches probeGjkExact bit-for-bit across ascending, tied, protruding, and degenerate point sets", () => {
    const cases: readonly {
      readonly points: readonly IAutoMovieVector3[];
      readonly direction: IAutoMovieVector3;
    }[] = [
      // Singleton (sphere core)
      {
        points: [{ x: 1.25, y: -0.75, z: 2.5 }],
        direction: { x: -0.3, y: 0.7, z: -0.6 },
      },
      // Pair (capsule core)
      {
        points: [
          { x: 0, y: -0.4, z: 0 },
          { x: 0, y: 0.4, z: 0 },
        ],
        direction: { x: 0.2, y: 0.9, z: -0.3 },
      },
      // Ascending order so the winner is last (tests 2-pass maximum certification)
      {
        points: Array.from({ length: 48 }, (_, i) => ({
          x: i * 0.03 - 0.7,
          y: Math.sin(i * 0.7) * 0.2,
          z: Math.cos(i * 1.1) * 0.2,
        })),
        direction: { x: 1.3, y: 0.25, z: -0.1 },
      },
      // Rounded tie with closer protruding vertex (Rump 2012 boundary)
      {
        points: [
          { x: 12, y: -2, z: 0 },
          { x: 7, y: 1, z: 0 },
          { x: 3, y: 4, z: 0 },
          { x: 3 - 2 ** -51, y: 4, z: 0 },
        ],
        direction: { x: -3, y: -4, z: 0 },
      },
      // NaN propagation
      {
        points: [
          { x: 1, y: 2, z: 3 },
          { x: Number.NaN, y: 0, z: 0 },
        ],
        direction: { x: 1, y: 0, z: 0 },
      },
      // Signed zero tie
      {
        points: [
          { x: -0, y: 0, z: 0 },
          { x: 0, y: 0, z: 0 },
        ],
        direction: { x: 1, y: 0, z: 0 },
      },
    ];

    for (const { points, direction } of cases) {
      const expected = probeGjkExact(points, direction);
      const actual = probeGjkExactCoords(pack(points), direction);
      assert.deepEqual(actual.point, expected.point);
      assert.ok(
        Object.is(actual.maximum, expected.maximum),
        `maximum mismatch: ${actual.maximum} vs ${expected.maximum}`,
      );
    }
  });
});
