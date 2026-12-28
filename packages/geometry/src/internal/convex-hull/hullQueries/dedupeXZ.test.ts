import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { dedupeXZ } from "./dedupeXZ";

describe("dedupeXZ", () => {
  const p = (x: number, z: number, y: number = 0): IAutoMovieVector3 => ({ x, y, z });

  test("keeps the first point at each XZ coordinate, ignoring y", () => {
    const a: IAutoMovieVector3 = p(0, 0, 5);
    const b: IAutoMovieVector3 = p(1, 0);
    const points: IAutoMovieVector3[] = [a, b, p(0, 0, -2), p(1, 0, 9)];
    const kept: IAutoMovieVector3[] = dedupeXZ(points);
    assert.equal(kept.length, 2);
    assert.equal(kept[0], a);
    assert.equal(kept[1], b);
  });

  test("returns distinct points unchanged in order", () => {
    const points: IAutoMovieVector3[] = [p(2, 1), p(0, 3), p(1, 1)];
    assert.deepEqual(dedupeXZ(points), points);
  });

  test("deduplicates distinct XZ coordinates in linear reads with repeated-X and duplicate controls", () => {
    let reads: number = 0;
    const points: IAutoMovieVector3[] = Array.from({ length: 200 }, (_, i) => ({
      get x(): number {
        ++reads;
        return i % 50;
      },
      y: i,
      get z(): number {
        ++reads;
        return Math.floor(i / 50);
      },
    }));
    // Add a duplicate at the end with differing y that must be dropped.
    points.push({ x: 0, y: 999, z: 0 });
    const kept: IAutoMovieVector3[] = dedupeXZ(points);
    assert.equal(kept.length, 200);
    assert.equal(kept[0], points[0]);
    // Quadratic scan reads > 20,000 times on 200 points; indexed map reads <= 4 * N.
    assert.ok(reads <= 800, `dedupeXZ read coordinates ${reads} times for 200 points`);
  });
});
