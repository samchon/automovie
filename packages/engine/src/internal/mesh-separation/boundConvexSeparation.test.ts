import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { boundConvexSeparation } from "./boundConvexSeparation";

describe("boundConvexSeparation", () => {
  test("refuses an empty feature, a negative target and a face whose differences overflow", () => {
    const M: number = Number.MAX_VALUE;
    assert.throws(() => boundConvexSeparation([], [p(1)]), /nonempty vertex runs/);
    assert.throws(() => boundConvexSeparation([p(0)], [p(1)], -1), /nonnegative/);
    assert.throws(() => boundConvexSeparation([p(-M), p(M), p(0, 1)], [p(0)]), /face differences/);
  });
});

function p(x: number, y: number = 0): IAutoMovieVector3 {
  return { x, y, z: 0 };
}
