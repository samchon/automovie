import type { IAutoMovieProjectionIntervals, IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit.ts";
import { measureProjectionIntervals } from "./measureProjectionIntervals";

describe("measureProjectionIntervals", () => {
  test("directed intervals enclose signed projections in the supplied frame", () => {
    const points: IAutoMovieVector3[] = [{ x: 3, y: 5, z: 11 }, { x: 0, y: 9, z: 13 }];
    const measured: IAutoMovieProjectionIntervals = measureProjectionIntervals(
      points,
      { x: 2, y: -4, z: 0 },
      { x: 1, y: 1, z: 100 },
    );
    // Scaling makes the projection (x - 1) / 2 - (y - 1).
    for (const [i, expected] of [-3, -8.5].entries()) {
      const [low, high] = measured.intervals[i]!;
      assert.ok(low <= expected && high >= expected && high - low < 1e-13);
    }
    const norm: number = Math.sqrt(1.25);
    assert.ok(measured.normUpper >= norm && measured.normUpper - norm < 1e-13);
  });

  test("measures from the first point by default and reads a zero direction as zero", () => {
    const points: IAutoMovieVector3[] = [{ x: 1, y: 2, z: 3 }, { x: 4, y: 2, z: 3 }];
    const measured: IAutoMovieProjectionIntervals = measureProjectionIntervals(points, { x: 5, y: 0, z: 0 });
    // The direction scales to x alone, so the points project to 0 and 3.
    // Each interval is rounded outward, so the origin's own projection encloses 0.
    const [low, high] = measured.intervals[0]!;
    assert.ok(low <= 0 && high >= 0 && high - low <= 1e-300, `${low}, ${high}`);
    assert.ok(measured.intervals[1]![0] <= 3 && measured.intervals[1]![1] >= 3);
    assert.ok(measured.normUpper >= 1 && measured.normUpper - 1 < 1e-15);
    assert.deepEqual(measureProjectionIntervals(points, { x: 0, y: 0, z: 0 }), {
      intervals: [[0, 0], [0, 0]],
      normUpper: 0,
    });
    assert.throws(() => measureProjectionIntervals([], { x: 1, y: 0, z: 0 }), /nonempty points/);
  });
});
