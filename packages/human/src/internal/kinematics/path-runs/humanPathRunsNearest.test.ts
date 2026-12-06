import type { IAutoMovieViewAxis } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { humanPathRunsNearest } from "./humanPathRunsNearest";

const AXIS: IAutoMovieViewAxis.IAxis = {
  at: (station: number) => ({ origin: [station, 0, 0], u: [0, 1, 0], v: [0, 0, 1] }),
};

describe("humanPathRunsNearest", () => {
  test("finds a station between the millimetre grid by its golden-section refinement", () => {
    assert.ok(Math.abs(humanPathRunsNearest(AXIS, 12, [7.25, 0, 0]) - 7.25) <= 1e-10);
    // An off-axis point's nearest station is its foot on the axis. There the distance
    // sqrt(20 + d^2) is flat to second order, so binary64 comparisons resolve d only to
    // about sqrt(2 * 20 * eps) ~ 1e-7 mm.
    assert.ok(Math.abs(humanPathRunsNearest(AXIS, 12, [3.6, 4, -2]) - 3.6) <= 1e-6);
  });

  test("stays inside the path for a point past either end", () => {
    assert.ok(humanPathRunsNearest(AXIS, 12, [-5, 0, 0]) <= 1e-9);
    assert.ok(Math.abs(humanPathRunsNearest(AXIS, 12, [20, 0, 0]) - 12) <= 1e-9);
  });
});
