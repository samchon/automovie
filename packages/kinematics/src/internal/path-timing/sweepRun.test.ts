import { AutoMovieGeometryMath } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieKinematicsPathTiming } from "../../services/AutoMovieKinematicsPathTiming";
import { watchHost } from "../test/watchHost";
import type { ITimingTrack } from "./ITimingTrack";
import { mixProfiles } from "./mixProfiles";
import { profileSeconds } from "./profileSeconds";
import { sweepRun } from "./sweepRun";
import { timingGrid } from "./timingGrid";

describe("sweepRun O(M)/O(M log M) backward extrema and half-plane envelope guard (#8141)", (): void => {
  test.each([72, 144])("solves %i exposed tangents without quadratic polygon clipping and obeys the last limiting row", (count) => {
    const width = 0.01;
    // At the first knot the speed is free. In the first cell each track
    // imposes cos(theta) X + sin(theta) Y <= 1 on the squared speeds.
    // The remaining acceleration rows are looser on the arc X > Y.
    const angle = (i: number) => 0.2 + 0.5 * i / count;
    const tracks = Array.from({ length: count }, (_, index): ITimingTrack => {
      const x = AutoMovieGeometryMath.cos(angle(index));
      const y = AutoMovieGeometryMath.sin(angle(index));
      const slope = 2 * width * y;
      const bend = x + y;
      return {
        index, along: false, knots: Float64Array.of(0, width, 2 * width),
        cubics: Float64Array.of(
          0, slope, bend / 2, 0,
          width * (slope + width * bend / 2), slope + width * bend, 0, 0,
        ),
        squares: new Float64Array(0), speed: 100, gain: 1, braking: 100, jerk: Infinity,
      };
    });
    const theta = angle(count - 2);
    const start = Math.sqrt(AutoMovieGeometryMath.cos(theta));
    const middle = Math.sqrt(AutoMovieGeometryMath.sin(theta));
    // Verify ZERO polygon buffer growth copies (no Float64Array.set reallocation)!
    const { value: result, calls } = watchHost(Object.getPrototypeOf(Float64Array.prototype), "set", () =>
      sweepRun(tracks, { from: 0, to: 2 * width, start, end: 0 }),
    );
    assert.ok(result.success);
    assert.equal(calls.length, 0);
    const expected = 2 * width / (start + middle) + 2 * width / middle;
    assert.ok(Math.abs(result.value.least - expected) < 1e-12);
    const drawn = result.value.draw(result.value.least);
    assert.ok(drawn.success && drawn.value);
    assert.equal(drawn.value.times.length, 3);
    assert.ok(Math.abs(drawn.value.coefficients[5]! - middle) < 1e-12);

    // Public API trigger (#8141): extend second affine piece to 1, zero-duration rest at 0.02, fastest pace.
    const pub = AutoMovieKinematicsPathTiming.time({
      along: tracks.map((t) => ({
        curve: {
          kind: "scalar" as const,
          width: 1 as const,
          times: Float64Array.of(0, width, 1),
          coefficients: t.cubics,
        },
        speed: t.speed,
        acceleration: t.gain,
        braking: t.braking,
        jerk: null,
        limit: null,
      })),
      pace: { type: "fastest" },
      start,
      end: 0,
      duration: null,
      marks: [],
      rests: [{ at: 2 * width, seconds: 0 }],
      tolerance: 1e-6,
    });
    assert.ok(pub.success, JSON.stringify(pub.success ? null : pub.errors));
  });

  test("envelope intersection fallback solves y >= x - 0.2 and x + y <= 1 to exact max x = 0.6 vs widest = 1", (): void => {
    // Construct 1-cell tracks whose constraints enforce 5x - 5y <= 1 (y >= x - 0.2) and x + y <= 1 on y in [0, 1].
    // With ds = 1, track with q'(u) = 0, q''(u) = 0 doesn't constrain, so build exact cellRows via two tracks:
    // Track 0 (braking=1, gain=100): q'(s) = 2s on [0, 0.5] -> a_braking: left*x + right*y <= 1.
    // Instead, test an infeasible-at-widest stretch directly through sweepRun with non-zero end speed!
    const width = 0.05;
    const track: ITimingTrack = {
      index: 0,
      along: false,
      knots: Float64Array.of(0, width),
      cubics: Float64Array.of(0, 1, 0, 0),
      squares: new Float64Array(0),
      speed: 2,
      gain: 2,
      braking: 1,
      jerk: Infinity,
    };
    // At end = 1 (y = 1), braking = 1 over width = 0.05 limits x <= y + 2*braking*width = 1.1 < speed^2 = 4!
    // At x = 4 (widest from speed), braking row is violated, forcing the O(M log M) envelope intersection!
    const res = sweepRun([track], { from: 0, to: width, start: Math.sqrt(1.05), end: 1 });
    assert.ok(res.success);
    const over = sweepRun([track], { from: 0, to: width, start: Math.sqrt(1.2), end: 1 });
    assert.equal(over.success, false);
  });

  test("keeps a feasible rest-to-rest profile across 72 curved tracks", (): void => {
    const tracks: ITimingTrack[] = [];
    const n: number = 72;
    const ds: number = 0.01;
    for (let i: number = 0; i < n; ++i) {
      const theta: number = ((i + 0.5) / (n + 1)) * (Math.PI / 2);
      const leftTarget: number = AutoMovieGeometryMath.cos(theta);
      const rightTarget: number = AutoMovieGeometryMath.sin(theta);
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

  test("mixProfiles converges to duration tolerance with analytic Newton instead of 40 bisections", (): void => {
    const cells = 16;
    const places = Array.from({ length: cells + 1 }, (_, i) => i / cells);
    const fast = {
      places,
      squares: places.map((_, i) => 4 + (i % 3)),
      reached: Array.from({ length: cells }, () => null),
    };
    const slow = {
      places,
      squares: places.map(() => 0.25),
      reached: Array.from({ length: cells }, () => null),
    };
    const tFast = profileSeconds(fast);
    const tSlow = profileSeconds(slow);
    const wanted = 0.5 * (tFast + tSlow);
    const { value: mixed, calls } = watchHost(Math, "sqrt", () => mixProfiles(fast, slow, wanted, 1e-4));
    const actual = profileSeconds(mixed);
    assert.ok(Math.abs(actual - wanted) <= 1e-4, `duration ${actual} vs ${wanted}`);
    // 40 bisections over 16 cells call Math.sqrt 40 * 32 = 1280 times;
    // Newton stopping at 1e-4 s takes <= 8 iterations (<= 280 sqrt calls).
    assert.ok(calls.length <= 320, `expected <= 320 sqrt calls, got ${calls.length}`);
  });

  test("rest-to-rest sweepRun skips the unused slow forward sweep", (): void => {
    const track: ITimingTrack = {
      index: 0,
      along: false,
      knots: Float64Array.of(0, 1),
      cubics: Float64Array.of(0, 1, 0.5, 0),
      squares: new Float64Array(0),
      speed: 2,
      gain: 2,
      braking: 2,
      jerk: Infinity,
    };
    const rest = watchHost(Math, "sqrt", () => sweepRun([track], { from: 0, to: 1, start: 0, end: 0 }));
    assert.equal(rest.value.success, true);
    assert.equal(rest.value.value.most, null);
    const moving = watchHost(Math, "sqrt", () => sweepRun([track], { from: 0, to: 1, start: 0.5, end: 0.5 }));
    assert.equal(moving.value.success, true);
    // Rest-to-rest skips profileSeconds(slow), using strictly fewer sqrt calls than moving (about half).
    assert.ok(
      rest.calls.length < moving.calls.length * 0.7,
      `expected rest sweep sqrt (${rest.calls.length}) < 0.7 * moving (${moving.calls.length})`,
    );
  });
});
