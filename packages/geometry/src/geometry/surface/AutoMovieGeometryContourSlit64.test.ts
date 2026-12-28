import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieGeometryContourSlit64 } from "./AutoMovieGeometryContourSlit64";

describe("AutoMovieGeometryContourSlit64", (): void => {
  test("projects points onto segments and opens oriented loops along their closest slit across scales", (): void => {
    for (const scale of [1e-2, 1, 1e2]) {
      // Interior projection onto segment along X.
      const mid = AutoMovieGeometryContourSlit64.closest(
        [0.4 * scale, 2 * scale, 0],
        [0, 0, 0],
        [1 * scale, 0, 0],
      );
      assert.ok(Math.abs(mid.t - 0.4) <= 1e-12);
      assert.ok(Math.abs(mid.distance - 2 * scale) <= 1e-11 * scale);

      // Zero-length segment stays at its endpoint (t = 0).
      const deg = AutoMovieGeometryContourSlit64.closest(
        [3 * scale, 4 * scale, 0],
        [0, 0, 0],
        [0, 0, 0],
      );
      assert.equal(deg.t, 0);
      assert.deepEqual(deg.p, [0, 0, 0]);
      assert.ok(Math.abs(deg.distance - 5 * scale) <= 1e-11 * scale);

      // join(): two squares facing each other with a midpoint vertex on B so an interior slit point is inserted on A.
      const loopA: AutoMovieVector3Tuple[] = [
        [0, 0, 0],
        [0, 0, 2 * scale],
        [-2 * scale, 0, 2 * scale],
        [-2 * scale, 0, 0],
      ];
      const loopB: AutoMovieVector3Tuple[] = [
        [scale, 0, scale],
        [3 * scale, 0, 0],
        [3 * scale, 0, 2 * scale],
      ];
      const insertions: number[] = [];
      const joined = AutoMovieGeometryContourSlit64.join(
        loopA,
        loopB,
        (_p, _a, _b, t) => insertions.push(t),
      );
      assert.ok(joined.length >= loopA.length + loopB.length + 2);
      const slit = [0, 0, scale];
      assert.deepEqual(joined, [slit, loopA[1], loopA[2], loopA[3], loopA[0], slit, ...loopB, loopB[0]]);
      assert.equal(insertions.length, 1);
      assert.ok(Math.abs(insertions[0]! - 0.5) <= 1e-12);
    }
  });
});
