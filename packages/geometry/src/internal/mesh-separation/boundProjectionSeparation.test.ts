import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { boundProjectionSeparation } from "./boundProjectionSeparation";

describe("boundProjectionSeparation", () => {
  test("a projection gap is conservative and contact has no positive bound", () => {
    const origin: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
    const axis: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };
    const above: IAutoMovieVector3 = { x: 35, y: -2, z: 1 };
    const separated: number = boundProjectionSeparation([origin], [above], axis);
    assert.ok(separated > 1 - 1e-13 && separated <= 1);
    assert.equal(boundProjectionSeparation([origin, above], [above], axis), 0);
    // A zero direction proves nothing, nor does an axis along which the
    // projections overlap.
    assert.equal(boundProjectionSeparation([origin], [above], origin), 0);
    assert.equal(boundProjectionSeparation([origin, { x: 2, y: 0, z: 0 }], [{ x: 0, y: 0, z: 1 }, { x: 2, y: 0, z: 1 }], { x: 1, y: 0, z: 0 }), 0);
  });

  test("refuses an empty side, an unrepresentable projection and an overflowing enclosure", () => {
    const M: number = Number.MAX_VALUE;
    assert.throws(() => boundProjectionSeparation([], [p(1)], p(1)), /nonempty vertices/);
    // Emptiness is refused before a zero direction could return its sentinel.
    assert.throws(() => boundProjectionSeparation([], [p(1)], p(0)), /nonempty vertices/);
    // -M and M project 2 M apart.
    assert.throws(() => boundProjectionSeparation([p(-M)], [p(M)], p(1)), /representable/);
    assert.throws(() => boundProjectionSeparation([p(0)], [p(M)], p(1)), /overflowing infinity/);
  });
});

function p(x: number): IAutoMovieVector3 {
  return { x, y: 0, z: 0 };
}
