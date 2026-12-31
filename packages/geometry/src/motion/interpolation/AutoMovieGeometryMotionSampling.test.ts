import type { IAutoMovieMinimumJerk } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { prepareMinimumJerk } from "../../internal/keyframes/motion-sampling/prepareMinimumJerk";
import { AutoMovieGeometryMotionSampling } from "./AutoMovieGeometryMotionSampling";

describe("AutoMovieGeometryMotionSampling", (): void => {
  test("defines 30 fps FRAME_STEP and enforces IMinimumJerk profile, share, and rate laws across boundaries", (): void => {
    assert.equal(AutoMovieGeometryMotionSampling.FRAME_STEP, 1 / 30);

    const jerk: AutoMovieGeometryMotionSampling.IMinimumJerk = prepareMinimumJerk();

    // Endpoint clamping outside [0, 1] and exact endpoint values.
    for (const u of [-1e6, -1, 0]) {
      assert.equal(jerk.share(u), 0);
      assert.equal(jerk.rate(u), 0);
      assert.deepEqual(jerk.profile(u), { s: 0, ds: 0, dds: 0 });
    }
    for (const u of [1, 2, 1e6]) {
      assert.equal(jerk.share(u), 1);
      assert.equal(jerk.rate(u), 0);
      assert.deepEqual(jerk.profile(u), { s: 1, ds: 0, dds: 0 });
    }

    // Symmetry and exact midpoint peak rate 15/8 = 1.875.
    const mid: IAutoMovieMinimumJerk.IProfile = jerk.profile(0.5);
    assert.equal(mid.s, 0.5);
    assert.equal(mid.ds, 1.875);
    assert.equal(mid.dds, 0);
    assert.equal(jerk.share(0.5), mid.s);
    assert.equal(jerk.rate(0.5), mid.ds);

    // Analytic derivatives match central finite differences across interior samples.
    const h: number = 1e-5;
    for (const u of [0.1, 0.25, 0.4, 0.6, 0.75, 0.9]) {
      const p: IAutoMovieMinimumJerk.IProfile = jerk.profile(u);
      assert.equal(jerk.share(u), p.s);
      assert.equal(jerk.rate(u), p.ds);
      const fdRate: number = (jerk.share(u + h) - jerk.share(u - h)) / (2 * h);
      const fdAccel: number = (jerk.rate(u + h) - jerk.rate(u - h)) / (2 * h);
      assert.ok(Math.abs(p.ds - fdRate) <= 1e-8);
      assert.ok(Math.abs(p.dds - fdAccel) <= 1e-6);
    }

    // The shares stay in the unit interval, and no slope exceeds the peak at the middle.
    for (let i: number = 0; i <= 32; ++i) {
      const u: number = i / 32;
      assert.ok(jerk.share(u) >= 0 && jerk.share(u) <= 1);
      assert.ok(jerk.rate(u) >= 0 && jerk.rate(u) <= 1.875);
    }
  });
});
