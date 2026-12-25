import { AutoMovieGeometryMath } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { ITimingTrack } from "./ITimingTrack";
import { sweepRun } from "./sweepRun";

describe("sweepRun polygon buffer growth and half-plane clipping guard", (): void => {
  test("grows polygon buffers cleanly past 64 live half-plane vertices without dropping constraints", (): void => {
    // Construct 72 distinct tracks with varied speed/gain/braking ratios across one cell [0, 1]
    // so the backward controllable polygon is clipped by > 64 non-redundant tangent half-planes,
    // exercising `ensurePoly` growth past initial polyCap = 64.
    const tracks: ITimingTrack[] = [];
    const n: number = 72;
    for (let i: number = 0; i < n; ++i) {
      // Vary curvature and speed bounds along a quarter-circle envelope in (x, y) = (sdot_0^2, sdot_1^2).
      const theta: number = ((i + 0.5) / (n + 1)) * (Math.PI / 2);
      const slope: number = 0.5 + AutoMovieGeometryMath.sin(theta);
      const gain: number = 2 + 3 * AutoMovieGeometryMath.cos(theta);
      const braking: number = 2 + 3 * AutoMovieGeometryMath.sin(theta);
      tracks.push({
        index: i,
        along: false,
        knots: Float64Array.of(0, 1),
        // Linear curve q(s) = slope * s -> q'(s) = slope, q''(s) = 0.
        cubics: Float64Array.of(0, slope, 0, 0),
        squares: new Float64Array(0),
        speed: 4,
        gain,
        braking,
        jerk: Infinity,
      });
    }
    const result = sweepRun(tracks, { from: 0, to: 1, start: 0, end: 0 });
    assert.equal(result.success, true);
    assert.ok(result.value.least > 0);
    assert.ok(result.value.most === null || result.value.most >= result.value.least);
    const drawn = result.value.draw(result.value.least);
    assert.equal(drawn.success, true);
  });
});
