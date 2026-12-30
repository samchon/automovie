import type { IAutoMovieMinimumJerk } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieGeometryMotionSampling } from "./AutoMovieGeometryMotionSampling";

/** Reference minimum-jerk quintic satisfying IAutoMovieGeometryMotionSampling.IMinimumJerk. */
function createMinimumJerk(): AutoMovieGeometryMotionSampling.IMinimumJerk {
  const share = (u: number): number => {
    if (u <= 0) return 0;
    if (u >= 1) return 1;
    const u2: number = u * u;
    const u3: number = u2 * u;
    return u3 * (10 + u * (-15 + 6 * u));
  };
  const rate = (u: number): number => {
    if (u <= 0 || u >= 1) return 0;
    const v: number = 1 - u;
    return 30 * u * u * v * v;
  };
  const profile = (u: number): IAutoMovieMinimumJerk.IProfile => {
    if (u <= 0) return { s: 0, ds: 0, dds: 0 };
    if (u >= 1) return { s: 1, ds: 0, dds: 0 };
    const u2: number = u * u;
    const v: number = 1 - u;
    return {
      s: u2 * u * (10 + u * (-15 + 6 * u)),
      ds: 30 * u2 * v * v,
      dds: 60 * u * v * (1 - 2 * u),
    };
  };
  return { profile, share, rate };
}

describe("AutoMovieGeometryMotionSampling", (): void => {
  test("defines 30 fps FRAME_STEP and enforces IMinimumJerk profile, share, and rate laws across boundaries", (): void => {
    assert.equal(AutoMovieGeometryMotionSampling.FRAME_STEP, 1 / 30);

    const jerk: AutoMovieGeometryMotionSampling.IMinimumJerk = createMinimumJerk();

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

    // Direct scalar share/rate calls perform zero profile object allocations and stay stateless.
    let profileCalls: number = 0;
    const guarded: AutoMovieGeometryMotionSampling.IMinimumJerk = {
      profile: (u: number) => {
        ++profileCalls;
        return jerk.profile(u);
      },
      share: jerk.share,
      rate: jerk.rate,
    };
    for (const n of [16, 32]) {
      for (let i: number = 0; i <= n; ++i) {
        const u: number = i / n;
        const s: number = guarded.share(u);
        const r: number = guarded.rate(u);
        assert.ok(s >= 0 && s <= 1);
        assert.ok(r >= 0 && r <= 1.875);
      }
    }
    assert.equal(profileCalls, 0);
  });
});
