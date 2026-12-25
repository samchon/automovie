import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieVector3 } from "@automovie/interface";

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

  test("never amplifies tangents when orthogonal projection leaves a negative ULP rounding residual", () => {
    // Non-axis-aligned chord where both end tangents point back along the chord:
    // subtracting the backward projection leaves a ~-1e-16 binary64 dot product,
    // which must clamp to alpha = beta = 0 (scale = 1) rather than dividing 3 / (-eps).
    const c = v(-0.0005996714574897349, 0, 0.00499220645634389);
    const t0 = v(0.003, 0, -0.01);
    const t1 = v(0.0002, 0, -0.0007);
    const limited = limitMonotoneTangents(
      [1, 1.5],
      [v(0, 0, 0), v(c.x * 0.5, 0, c.z * 0.5)],
      [false],
      [t0, t1],
    );
    for (const [idx, out] of limited.entries()) {
      const orig = idx === 0 ? t0 : t1;
      const outLen: number = AutoMovieGeometryVector3.length(out);
      const origLen: number = AutoMovieGeometryVector3.length(orig);
      assert.ok(
        outLen <= origLen + 1e-12,
        `tangent[${idx}] amplified: |out|=${outLen} > |orig|=${origLen}`,
      );
    }
  });
});
