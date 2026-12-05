import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../test/src/support/unit";
import { boundProjectionSeparation } from "./boundProjectionSeparation";

describe("boundProjectionSeparation", () => {
  test("refuses an empty side, an unrepresentable projection and an overflowing enclosure", () => {
    const M: number = Number.MAX_VALUE;
    assert.throws(() => boundProjectionSeparation([], [p(1)], p(1)), /nonempty vertices/);
    // -M and M project 2 M apart.
    assert.throws(() => boundProjectionSeparation([p(-M)], [p(M)], p(1)), /representable/);
    assert.throws(() => boundProjectionSeparation([p(0)], [p(M)], p(1)), /overflowing infinity/);
  });
});

function p(x: number): IAutoMovieVector3 {
  return { x, y: 0, z: 0 };
}
