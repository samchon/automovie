import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { limitMonotoneTangents } from "./limitMonotoneTangents";

const v = (x: number, y: number = 0, z: number = 0): IAutoMovieVector3 => ({ x, y, z });

describe("limitMonotoneTangents", () => {
  test("scales a tangent pair into the Fritsch–Carlson region 2α + β ≤ 3, α + 2β ≤ 3", () => {
    // Chord velocity 1 m/s: α = 4, β = 0 scales both by 3/8.
    const limited = limitMonotoneTangents([0, 1], [v(0), v(1)], [false], [v(4), v(0)]);
    assert.deepEqual(limited, [v(1.5), v(0)]);
  });

  test("drops a tangent's component pointing back along the chord", () => {
    // (−2, 1) loses its −2 along +x; α = 0, β = 1 already sits in the region.
    const limited = limitMonotoneTangents([0, 1], [v(0), v(1)], [false], [v(-2, 1), v(1)]);
    assert.deepEqual(limited, [v(0, 1), v(1)]);
  });

  test("gives a knot shared by two intervals the smaller of their scales", () => {
    // Chords 1 m/s then 2 m/s: the first sees β = 2 (scale 3/4), the second α = 1 (scale 1).
    const limited = limitMonotoneTangents([0, 1, 2], [v(0), v(1), v(3)], [false, false], [v(0), v(2), v(0)]);
    assert.deepEqual(limited.map((tangent) => tangent.x), [0, 1.5, 0]);
  });

  test("leaves held and stationary intervals alone", () => {
    const tangents = [v(5), v(-5)];
    assert.deepEqual(limitMonotoneTangents([0, 1], [v(0), v(1)], [true], tangents), tangents);
    assert.deepEqual(limitMonotoneTangents([0, 1], [v(2), v(2)], [false], tangents), tangents);
  });
});
