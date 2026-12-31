import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieKinematicsPathTiming } from "../../services/AutoMovieKinematicsPathTiming";
import { LENGTH_CLOSENESS } from "./LENGTH_CLOSENESS";
import { lengthPieces } from "./lengthPieces";
import { lengthTable } from "./lengthTable";
import type { ITimingTrack } from "./ITimingTrack";

describe("lengthPieces outward Bernstein certification (#8145)", (): void => {
  test("catches the +50.14e-6 interior speed overshoot at t=0.8s missed by 5 probes", (): void => {
    // Public counterexample from transfer-and-timing.md (#8145):
    // s(u) = 0.99423 u + 0.00577 u^3 on [0, 1], speed = 1, accel = braking = 100, jerk = null,
    // start = 1 / 0.99423, end = 1 / 1.01154, tolerance = 1e-6.
    const timed = AutoMovieKinematicsPathTiming.time({
      along: [
        {
          curve: {
            kind: "scalar",
            width: 1,
            times: Float64Array.of(0, 1),
            coefficients: Float64Array.of(0, 0.99423, 0, 0.00577),
          },
          speed: 1,
          acceleration: 100,
          braking: 100,
          jerk: null,
          limit: null,
        },
      ],
      pace: { type: "fastest" },
      start: 1 / 0.99423,
      end: 1 / 1.01154,
      duration: null,
      marks: [],
      rests: [],
      tolerance: 1e-6,
    });
    if (!timed.success) assert.fail(JSON.stringify(timed.errors));
    const progress = timed.value.progress;
    const duration = timed.value.duration;
    // Must have subdivided beyond a single piece to keep physical speed error <= LENGTH_CLOSENESS everywhere!
    assert.ok(progress.times.length > 2, `expected subdivision beyond 1 piece, got ${progress.times.length - 1}`);
    const val = new Float64Array(1);
    const rate = new Float64Array(1);
    let maxSpeedErr = 0;
    for (let i = 0; i <= 400; ++i) {
      const t = (i / 400) * duration;
      AutoMovieGeometryCubicPieceOperations.readStagedCurve(progress, t, i === 400 ? "left" : "right", val, rate);
      const u = val[0]!;
      const pDot = rate[0]!;
      const sPrime = 0.99423 + 3 * 0.00577 * u * u;
      const physSpeed = sPrime * pDot;
      const err = Math.abs(physSpeed - 1);
      if (err > maxSpeedErr) maxSpeedErr = err;
    }
    assert.ok(
      maxSpeedErr <= LENGTH_CLOSENESS + 1e-9,
      `physical speed overshoot ${maxSpeedErr} exceeds ${LENGTH_CLOSENESS}`,
    );
  });

  test("affine scalar and vector tracks certify in one piece per cell across N and 2N cells", (): void => {
    for (const cells of [8, 16]) {
      const scalarTrack: ITimingTrack = {
        index: 0,
        along: false,
        knots: Float64Array.of(0, 1),
        cubics: Float64Array.of(0, 2, 0, 0),
        squares: new Float64Array(0),
        speed: 4,
        gain: 10,
        braking: 10,
        jerk: 100,
      };
      const times = Array.from({ length: cells + 1 }, (_, i) => i / cells);
      const coefficients: number[] = [];
      for (let i = 0; i < cells; ++i) {
        const s0 = (2 * i) / cells;
        coefficients.push(s0, 2, 0, 0);
      }
      const table = lengthTable(scalarTrack, 0, 1);
      const res = lengthPieces(
        scalarTrack,
        table,
        {
          speed: 4,
          gain: 10,
          braking: 10,
          jerk: 100,
          speedTrack: 0,
          gainTrack: 0,
          brakingTrack: 0,
          jerkTrack: 0,
        },
        { times, coefficients },
        1e-6,
      );
      assert.ok(res.success);
      assert.equal(res.value.times.length, cells + 1);
    }
  });
});
