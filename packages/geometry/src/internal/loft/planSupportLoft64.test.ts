import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieConvexSupportLoft } from "@automovie/interface";

import { planSupportLoft64 } from "./planSupportLoft64";

/** A box section with faces at x = 2, z = 1, x = -1 and z = -1 m. */
const prism: IAutoMovieConvexSupportLoft = {
  planes: [
    { id: "right", normal: [1, 0] },
    { id: "front", normal: [0, 1] },
    { id: "left", normal: [-1, 0] },
    { id: "back", normal: [0, -1] },
  ],
  spans: [
    {
      interval: { lowerY: 1, upperY: 4 },
      offsets: [
        [2, 2, 2, 2],
        [1, 1, 1, 1],
        [1, 1, 1, 1],
        [1, 1, 1, 1],
      ],
    },
  ],
};

describe("planSupportLoft64", () => {
  test("intersects each non-parallel plane pair at its corner, by Cramer's rule", () => {
    const planned = planSupportLoft64(prism, 1e-6, 1e-6, 0, 4);
    assert.ok(planned.success);
    const plan = planned.value;
    const corners: [string, number, number, number][] = [...plan.spans[0]!.curves].map(
      ([key, curve]): [string, number, number, number] => [key, curve.determinant, curve.x[0]!, curve.z[0]!],
    );
    assert.deepEqual(corners, [
      ["0:1", 1, 2, 1],
      ["0:3", -1, 2, -1],
      ["1:2", 1, -1, 1],
      ["2:3", 1, -1, -1],
    ]);
  });

  test("keeps a constant prism eventless with one single-segment interval", () => {
    const planned = planSupportLoft64(prism, 1e-6, 1e-6, 0, 4);
    assert.ok(planned.success);
    const plan = planned.value;
    assert.equal(plan.events, 0);
    assert.equal(plan.tolerance, 1e-6);
    assert.deepEqual(
      plan.spans[0]!.stations.map((station): number => station.phase),
      [0, 1],
    );
    assert.equal(plan.spans[0]!.intervals.length, 1);
    const interval = plan.spans[0]!.intervals[0]!;
    assert.equal(interval.segments, 1);
    assert.equal(interval.pairs.length, 4);
    assert.equal(new Set(interval.pairs).size, 4);
    assert.equal(interval.faces.length, 4);
  });

  test("shares a station among planes that meet at once, not between two meetings", () => {
    // Slanted planes pass the corner (2, 1), 2.2 and 2 from the axis.
    type Row = [number, number, number, number];
    const cut = (rows: readonly [readonly [number, number], Row][]): IAutoMovieConvexSupportLoft => ({
      planes: [prism.planes[0]!, ...rows.map(([normal], i) => ({ id: "cut" + i, normal: [...normal] as [number, number] })), ...prism.planes.slice(1)],
      spans: [{ interval: { lowerY: 1, upperY: 4 }, offsets: [prism.spans[0]!.offsets[0]!, ...rows.map(([, offsets]) => offsets), ...prism.spans[0]!.offsets.slice(1)] }],
    });
    const phases = (loft: IAutoMovieConvexSupportLoft): number[] => {
      const planned = planSupportLoft64(loft, 1e-6, 1e-3, 4, 1000);
      assert.ok(planned.success);
      return planned.value.spans[0]!.stations.map((station): number => station.phase);
    };
    const rise = (offset: number): Row => [offset - 0.3, offset - 0.1, offset + 0.1, offset + 0.3];
    const once = phases(cut([[[0.8, 0.6], rise(2.2)], [[0.6, 0.8], rise(2)]]));
    assert.equal(once.length, 3);
    assert.ok(Math.abs(once[1]! - 0.5) < 1e-12);
    // Out past the corner and back: the same three planes meet twice.
    const twice = phases(cut([[[0.6, 0.8], [1.9, 2.1, 2.1, 1.9]]]));
    assert.equal(twice.length, 4);
    assert.ok(twice[1]! < 0.5 && Math.abs(twice[1]! + twice[2]! - 1) < 1e-12);
  });

  test("refuses a cell budget smaller than the section's boundary curves", () => {
    const rejected = planSupportLoft64(prism, 1e-6, 1e-6, 0, 3);
    assert.ok(!rejected.success);
    assert.equal(rejected.value, null);
    assert.equal(rejected.errors[0]?.path, "$input.maxCells");
    assert.match(rejected.errors[0]!.reason, /support-cell-budget-exhausted: the next interval exceeds the cell budget/);
  });
});
