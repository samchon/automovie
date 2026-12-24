import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMoviePropBox, IAutoMovieVector3 } from "@automovie/interface";

import { segmentBoxDistance } from "./segmentBoxDistance";

const box: IAutoMoviePropBox = { min: { x: 0, y: 0, z: 0 }, max: { x: 2, y: 1, z: 3 } };
const at = (x: number, y: number, z: number): IAutoMovieVector3 => ({ x, y, z });

describe("segmentBoxDistance", (): void => {
  test("is zero for a segment that crosses, enters or lies inside", (): void => {
    assert.equal(segmentBoxDistance(at(-1, 0.5, 1), at(3, 0.5, 1), box), 0);
    assert.equal(segmentBoxDistance(at(1, 5, 1), at(1, 0.5, 1), box), 0);
    assert.equal(segmentBoxDistance(at(1, 0.5, 1), at(1.5, 0.5, 2), box), 0);
  });

  test("reads a face, an edge and a corner", (): void => {
    assert.equal(segmentBoxDistance(at(0.5, 1.25, 1), at(1.5, 1.25, 1), box), 0.25);
    // Past the edge x = 2, y = 1 a slanted line x + y = 5 stays 2 / sqrt 2 away.
    assert.ok(Math.abs(segmentBoxDistance(at(5, 0, 1), at(0, 5, 1), box) - Math.SQRT2) < 1e-14);
    assert.equal(segmentBoxDistance(at(5, 5, 3), at(5, 5, 3), box), 5);
  });

  test("a diagonal passes a corner that lies inside its own box", (): void => {
    // The box of this segment holds the corner (2, 1), the segment does not.
    const distance: number = segmentBoxDistance(at(1, 4, 1), at(6, -1, 1), box);
    assert.ok(Math.abs(distance - Math.SQRT2) < 1e-14);
  });

  test("no sampled point of a slanted segment is nearer, and one is as near", (): void => {
    for (const [a, b] of [
      [at(-3, 2, 7), at(4, -1, -2)],
      [at(3, -2, 4), at(2.5, 6, 3.5)],
      [at(-1, -1, -1), at(-0.5, 4, 5)],
    ] as const) {
      const distance: number = segmentBoxDistance(a, b, box);
      let sampled: number = Infinity;
      const steps: number = 20_000;
      for (let i: number = 0; i <= steps; ++i) {
        const point: number[] = (["x", "y", "z"] as const).map((axis): number => {
          const place: number = a[axis] + ((b[axis] - a[axis]) * i) / steps;
          return place - Math.min(box.max[axis], Math.max(box.min[axis], place));
        });
        sampled = Math.min(sampled, Math.hypot(...point));
      }
      const step: number = Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z) / steps;
      assert.ok(distance <= sampled + 1e-12 && sampled <= distance + step);
    }
  });
});
