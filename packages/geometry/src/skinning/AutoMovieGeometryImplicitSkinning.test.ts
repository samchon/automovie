import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieGeometryImplicitSkinning } from "./AutoMovieGeometryImplicitSkinning";

describe("AutoMovieGeometryImplicitSkinning", (): void => {
  test("partitions ranges and bakes adaptive in-betweens individually and in lockstep batches", (): void => {
    // partitionRange: empty count -> [], positive counts -> contiguous covering [0, count).
    assert.deepEqual(AutoMovieGeometryImplicitSkinning.partitionRange(0, 4, 2), []);
    for (const [count, maxRanges, minGrain] of [
      [3, 4, 5],
      [10, 3, 2],
      [17, 5, 1],
    ] as const) {
      const ranges = AutoMovieGeometryImplicitSkinning.partitionRange(
        count,
        maxRanges,
        minGrain,
      );
      assert.ok(ranges.length >= 1 && ranges.length <= maxRanges);
      assert.equal(ranges[0]!.start, 0);
      assert.equal(ranges.at(-1)!.end, count);
      for (let i: number = 1; i < ranges.length; ++i)
        assert.equal(ranges[i]!.start, ranges[i - 1]!.end);
    }

    // bakeInBetweens: linear displacement keeps only endpoints; nonlinear/kinked refines and respects limit.
    for (const scale of [1e-2, 1, 1e2]) {
      const linear = AutoMovieGeometryImplicitSkinning.bakeInBetweens({
        from: 0,
        to: scale,
        tolerance: 1e-6 * scale,
        limit: 16,
        sample: (angle: number) => ({
          vertices: new Int32Array([0]),
          shifts: new Float64Array([angle, -0.5 * angle, 0.25 * angle]),
        }),
      });
      assert.equal(linear.length, 2);
      assert.equal(linear[0]!.angle, 0);
      assert.equal(linear[1]!.angle, scale);

      const kink = (angle: number) => {
        const u: number = angle / scale;
        const active: number = u > 0.6 ? (u - 0.6) * scale : 0;
        return active > 0
          ? {
              vertices: new Int32Array([2]),
              shifts: new Float64Array([0, active, 0]),
            }
          : { vertices: new Int32Array(0), shifts: new Float64Array(0) };
      };
      const refined = AutoMovieGeometryImplicitSkinning.bakeInBetweens({
        from: 0,
        to: scale,
        tolerance: 1e-3 * scale,
        limit: 8,
        sample: kink,
      });
      assert.ok(refined.length > 2 && refined.length <= 8);
      for (let i: number = 1; i < refined.length; ++i)
        assert.ok(refined[i]!.angle > refined[i - 1]!.angle);

      // Lockstep batch matches single-spec baking identically.
      const batch = AutoMovieGeometryImplicitSkinning.bakeInBetweensBatch(
        [
          { from: 0, to: scale, tolerance: 1e-3 * scale, limit: 8 },
          { from: -scale, to: scale, tolerance: 1e-6 * scale, limit: 2 },
        ],
        (requests) =>
          requests.map((req) =>
            req.specIndex === 0
              ? kink(req.angle)
              : {
                  vertices: new Int32Array([0]),
                  shifts: new Float64Array([req.angle * req.angle, 0, 0]),
                },
          ),
      );
      assert.equal(batch.length, 2);
      assert.deepEqual(
        batch[0]!.map((s) => s.angle),
        refined.map((s) => s.angle),
      );
      assert.equal(batch[1]!.length, 2);
    }

    // Empty batch -> []; non-increasing or NaN ranges throw.
    assert.deepEqual(
      AutoMovieGeometryImplicitSkinning.bakeInBetweensBatch([], () => []),
      [],
    );
    for (const [from, to] of [
      [1, 1],
      [2, 1],
      [Number.NaN, 1],
      [0, Number.NaN],
      [0, Number.POSITIVE_INFINITY],
    ] as const) {
      assert.throws(() =>
        AutoMovieGeometryImplicitSkinning.bakeInBetweens({
          from,
          to,
          tolerance: 1e-3,
          limit: 4,
          sample: () => ({
            vertices: new Int32Array(0),
            shifts: new Float64Array(0),
          }),
        }),
      );
    }
  });
});
