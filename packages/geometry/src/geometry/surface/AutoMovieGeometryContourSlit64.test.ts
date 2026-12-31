import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieGeometryContourSlit64 } from "./AutoMovieGeometryContourSlit64";

describe("AutoMovieGeometryContourSlit64", (): void => {
  test("projects an interior slit foot across extreme binary64 scales", () => {
    for (const s of [1e160, 1e-180, 1, 1e160]) {
      const { t, p, distance } = AutoMovieGeometryContourSlit64.closest(
        [0, s, 0], [-s, 0, 0], [s, 0, 0],
      );
      assert.equal(t, 0.5);
      assert.deepEqual(p, [0, 0, 0]);
      assert.equal(distance, s);
    }
  });

  test("retains both interior slit feet when squared lengths overflow or vanish", () => {
    for (const s of [1e90, 1e-90, 1e160, 1e-180, 1, 1e90]) {
      const feet: number[] = [];
      const joined = AutoMovieGeometryContourSlit64.join(
        [[-s, 0, 0], [s, 0, 0], [0, 0, -s]],
        [[0, -s, s], [0, s, s], [0, 0, 2 * s]],
        (_point, _a, _b, t) => feet.push(t),
      );
      assert.deepEqual(feet, [0.5, 0.5]);
      assert.deepEqual(joined[0], [0, 0, 0]);
      assert.deepEqual(joined[5], [0, 0, s]);
    }
  });

  for (const n of [32, 64])
    test(`bounds slit candidate reads for ${n} separated edges and restores tie order`, () => {
      let reads = 0;
      const ring = (y: number) => Array.from({ length: n }, (_, i) =>
        new Proxy<AutoMovieVector3Tuple>([i, y, 0], {
          get(target, key) {
            if (key === "0" || key === "1" || key === "2") ++reads;
            return Reflect.get(target, key);
          },
        }),
      );
      const a = ring(0);
      const b = ring(1);
      const join = () => {
        reads = 0;
        const result = AutoMovieGeometryContourSlit64.join(a, b, () => assert.fail());
        // Only overlapping or adjacent unit edges and the two long closing
        // edges need projections. Counting coordinates also includes setup.
        assert.ok(reads <= 512 * n, `${reads} coordinate reads`);
        assert.equal(result[0], a[0]);
        assert.equal(result[n + 1], b[0]);
        return result;
      };
      const first = join();
      assert.deepEqual(join(), first);
      b[0] = [0, 0, 0];
      assert.equal(join()[n + 1], b[0]);
      b[0] = [0, 1, 0];
      assert.deepEqual(join(), first);
    });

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
