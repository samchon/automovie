import { AutoMovieGeometryMath } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { ITimingTrack } from "./ITimingTrack";
import { sweepRun } from "./sweepRun";
import { timingGrid } from "./timingGrid";

describe("sweepRun polygon buffer growth and half-plane clipping guard", (): void => {
  test("grows polygon buffers cleanly past 64 live half-plane vertices without dropping constraints", (): void => {
    // Construct 72 curved tracks whose positive-curvatures produce 72 distinct quarter-circle
    // tangent half-planes cos(theta_i)*x + sin(theta_i)*y <= 1 on the last cell, growing the
    // controllable polygon beyond polyCap = 64.
    const tracks: ITimingTrack[] = [];
    const n: number = 72;
    const ds: number = 0.01;
    for (let i: number = 0; i < n; ++i) {
      const theta: number = ((i + 0.5) / (n + 1)) * (Math.PI / 2);
      const leftTarget: number = AutoMovieGeometryMath.cos(theta);
      const rightTarget: number = AutoMovieGeometryMath.sin(theta);
      // Acceleration row: left = (a - v/ds)/gain, right = (a + v/ds)/gain ->
      // set gain = 1, a = (right + left)/2, v = (right - left)*ds/2.
      const a: number = 0.5 * (rightTarget + leftTarget);
      const v: number = 0.5 * (rightTarget - leftTarget) * ds;
      tracks.push({
        index: i,
        along: false,
        knots: Float64Array.of(0, 1),
        // Quadratic curve q(s) = v*s + 0.5*a*s^2 -> q'(s) = v + a*s, q''(s) = a.
        cubics: Float64Array.of(0, v, 0.5 * a, 0),
        squares: new Float64Array(0),
        speed: 100,
        gain: 1,
        braking: 100,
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

  test("timingGrid preserves closely spaced distinct track knots like 0.5 and 0.50000005", (): void => {
    const track: ITimingTrack = {
      index: 0,
      along: false,
      knots: Float64Array.of(0, 0.5, 0.50000005, 1),
      cubics: Float64Array.of(
        0, 0, 0, 0,
        0, 200, 0, 0,
        1e-5, 0, 0, 0,
      ),
      squares: new Float64Array(0),
      speed: 1,
      gain: 10,
      braking: 10,
      jerk: Infinity,
    };
    const grid = timingGrid([track], 0, 1);
    assert.ok(grid.includes(0.5), "grid must keep 0.5");
    assert.ok(grid.includes(0.50000005), "grid must keep 0.50000005");
  });
});
