import assert from "node:assert/strict";
import { describe, it } from "vitest";

import type { IAutoMoviePlanarPoint } from "@automovie/interface";

import { createRandom } from "../counter-random/createRandom";
import { samplePoissonDisk } from "./samplePoissonDisk";

describe("samplePoissonDisk", (): void => {
  it("keeps the distance and stays in the rectangle",(): void => {
    for (const [width, depth, distance] of [
      [20, 12, 1],
      [3, 40, 1.7],
      [0.5, 0.5, 2],
    ] as const) {
      const points: IAutoMoviePlanarPoint[] = sample(width, depth, distance);
      points.forEach(({ x, y }, i): void => {
        assert.ok(x >= 0 && y >= 0 && x <= width && y <= depth);
        for (const other of points.slice(i + 1))
          assert.ok(Math.hypot(other.x - x, other.y - y) >= distance);
      });
    }
    assert.ok(sample(20, 12, 1).length > 1);
    // The diagonal is shorter than the distance, so no second point fits.
    assert.equal(sample(0.5, 0.5, 2).length, 1);
  });

  it("follows the seed alone", (): void => {
    assert.deepEqual(sample(9, 9, 1), sample(9, 9, 1));
    assert.notDeepEqual(
      sample(9, 9, 1),
      samplePoissonDisk(9, 9, 1, createRandom("00000000000000ff")),
    );
  });
});

function sample(
  width: number,
  depth: number,
  distance: number,
): IAutoMoviePlanarPoint[] {
  return samplePoissonDisk(width, depth, distance, createRandom("0123456789abcdef"));
}
