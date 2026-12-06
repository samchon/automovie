import type { IAutoMovieViewAxis } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { humanPathRunsEnds } from "./humanPathRunsEnds";

const AXIS: IAutoMovieViewAxis.IAxis = {
  at: (station: number) => ({ origin: [station, 0, 0], u: [0, 1, 0], v: [0, 0, 1] }),
};

describe("humanPathRunsEnds", () => {
  test("puts zero at the first centre, each interior centre's nearest station, and the length at the last", () => {
    const ends: number[] = humanPathRunsEnds(AXIS, [[0, 0, 0], [7.25, 0, 0], [12, 0, 0]]);
    [0, 7.25, 12].forEach((expected: number, k: number): void =>
      assert.ok(Math.abs((ends[k] ?? NaN) - expected) <= 1e-10, `${ends}`),
    );
  });

  test("refuses centres whose run ends do not increase", () => {
    assert.throws(
      () => humanPathRunsEnds(AXIS, [[0, 0, 0], [5, 0, 0], [2, 0, 0], [12, 0, 0]]),
      /run ends must increase/,
    );
  });
});
