import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { assert, describe, it } from "../../../../../tooling/test-runner/src/support/unit";
import { unitAxisDirection } from "./unitAxisDirection";

describe("unitAxisDirection", () => {
  function near(a: readonly number[], b: readonly number[]): boolean {
    return a.every((v, i) => Math.abs(v - b[i]!) <= 1e-15);
  }

  it("divides by an ordinary norm", () => {
    assert.ok(near(unitAxisDirection([3, 0, 4], 5), [0.6, 0, 0.8]));
  });

  it("keeps the direction of a subnormal or overflowing vector", () => {
    const tiny: number = 2 ** -1070;
    assert.ok(near(unitAxisDirection([3 * tiny, 0, 4 * tiny], 5 * tiny), [0.6, 0, 0.8]));
    const huge: number = Number.MAX_VALUE * 0.75;
    assert.ok(near(unitAxisDirection([huge, huge, 0], Infinity), [Math.SQRT1_2, Math.SQRT1_2, 0]));
  });

  it("returns a zero vector or a zero norm unchanged for the caller's admission", () => {
    const zero: AutoMovieVector3Tuple = [0, 0, 0];
    assert.equal(unitAxisDirection(zero, 0), zero);
    const vector: AutoMovieVector3Tuple = [1, 0, 0];
    assert.equal(unitAxisDirection(vector, 0), vector);
  });
});
