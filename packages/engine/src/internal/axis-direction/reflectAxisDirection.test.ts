import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { assert, describe, it } from "../../../../../tooling/test-runner/src/support/unit";
import { reflectAxisDirection } from "./reflectAxisDirection";

describe("reflectAxisDirection", () => {
  it("reflects across the plane normal to an ordinary Householder direction", () => {
    assert.deepEqual(reflectAxisDirection([1, 2, 3], [0, 0, 2], 4), [1, 2, -3]);
    assert.deepEqual(reflectAxisDirection([1, 0, 0], [1, -1, 0], 2), [0, 1, 0]);
  });

  it("reflects through the unit normal when the squared norm overflows or is subnormal", () => {
    const far: AutoMovieVector3Tuple = reflectAxisDirection([1, 2, 3], [0, 0, 1e200], Infinity);
    assert.ok(Math.abs(far[0] - 1) <= 1e-15 && Math.abs(far[1] - 2) <= 1e-15);
    assert.ok(Math.abs(far[2] + 3) <= 1e-14);
    assert.deepEqual(reflectAxisDirection([1, 2, 3], [0, 2 ** -600, 0], 0), [1, -2, 3]);
  });

  it("keeps the vector for a zero direction", () => {
    const vector: AutoMovieVector3Tuple = [1, 2, 3];
    assert.equal(reflectAxisDirection(vector, [0, 0, 0], 0), vector);
  });
});
