import type { IAutoMovieConvexSupportLoft } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IAutoMovieSupportLoftPlan64 } from "./IAutoMovieSupportLoftPlan64";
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
    const plan: IAutoMovieSupportLoftPlan64 = planSupportLoft64(prism, 1e-6, 1e-6, 0, 4);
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
    const plan: IAutoMovieSupportLoftPlan64 = planSupportLoft64(prism, 1e-6, 1e-6, 0, 4);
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

  test("refuses a cell budget smaller than the section's boundary curves", () => {
    assert.throws(
      () => planSupportLoft64(prism, 1e-6, 1e-6, 0, 3),
      /support-cell-budget-exhausted: no geometry emitted/,
    );
  });
});
