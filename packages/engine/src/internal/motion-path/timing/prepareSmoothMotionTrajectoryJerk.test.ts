import type { IAutoMovieSpeedProfile } from "@automovie/interface";

import { nclose } from "../../../../../../tooling/test-runner/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareSmoothMotionTrajectoryJerk } from "./prepareSmoothMotionTrajectoryJerk";

// A rest-to-rest triangle: 2 m/s² for 1 s, then −2 m/s² for 1 s, covering 2 m.
// d(t) = t² on [0, 1] and 1 + 2u − u² with u = t − 1 on [1, 2].
function state(t: number): IAutoMovieSpeedProfile.IState {
  if (t <= 0) return { distance: 0, speed: 0, acceleration: 0 };
  if (t <= 1) return { distance: t * t, speed: 2 * t, acceleration: 2 };
  if (t < 2) {
    const u: number = t - 1;
    return { distance: 1 + 2 * u - u * u, speed: 2 - 2 * u, acceleration: -2 };
  }
  return { distance: 2, speed: 0, acceleration: 0 };
}

const TRIANGLE: IAutoMovieSpeedProfile.IProfile = {
  phases: [
    { start: 0, end: 1, from: 0, to: 1, speed: 0, acceleration: 2, anchor: "start", stretch: 0 },
    { start: 1, end: 2, from: 1, to: 2, speed: 2, acceleration: -2, anchor: "start", stretch: 0 },
  ],
  stretches: [],
  start: 0,
  end: 2,
  length: 2,
  peak: 2,
  at: state,
  when: (distance: number): number => (distance <= 1 ? Math.sqrt(distance) : 2 - Math.sqrt(2 - distance)),
};

// ∫₀ᵗ d: t³/3 on [0, 1], then 1/3 + u + u² − u³/3, then 2 + 2(t − 2) past the end.
function integral(t: number): number {
  if (t <= 0) return 0;
  if (t <= 1) return (t * t * t) / 3;
  if (t <= 2) {
    const u: number = t - 1;
    return 1 / 3 + u + u * u - (u * u * u) / 3;
  }
  return 2 + 2 * (t - 2);
}

describe("prepareSmoothMotionTrajectoryJerk", () => {
  const w = 0.5;
  const smooth = prepareSmoothMotionTrajectoryJerk(TRIANGLE, w);

  test("extends the profile by one window", () => {
    assert.equal(smooth.window, w);
    assert.equal(smooth.end, 2.5);
  });

  test("averages distance over the trailing window and differences the profile across it", () => {
    for (const t of [0.25, 1, 1.4, 2.25]) {
      const read = smooth.at(t);
      const here = state(t);
      const back = state(t - w);
      assert.ok(nclose(read.distance, (integral(t) - integral(t - w)) / w, 1e-14), `${t}: ${read.distance}`);
      assert.ok(nclose(read.speed, (here.distance - back.distance) / w, 1e-14), `${t}`);
      assert.ok(nclose(read.acceleration, (here.speed - back.speed) / w, 1e-14), `${t}`);
      assert.ok(nclose(read.jerk, (here.acceleration - back.acceleration) / w, 1e-14), `${t}`);
    }
    // Leaving rest the jerk is the full 2 m/s² step over the window.
    assert.equal(smooth.at(0.25).jerk, 4);
  });

  test("rests before the start and at the full length after the window ends", () => {
    assert.deepEqual(smooth.at(-1), { distance: 0, speed: 0, acceleration: 0, jerk: 0 });
    assert.deepEqual(smooth.at(2.5), { distance: 2, speed: 0, acceleration: 0, jerk: 0 });
  });

  test("reaches the start at no distance and the rest distance a window after the profile does", () => {
    assert.equal(smooth.when(0), 0);
    assert.equal(smooth.when(-3), 0);
    assert.equal(smooth.when(2), 2.5);
    assert.equal(smooth.when(9), 2.5);
  });

  test("finds an interior distance on the averaged curve", () => {
    const t: number = smooth.when(1);
    assert.ok(nclose(smooth.at(t).distance, 1, 1e-12), `${t}`);
  });

  test("passes a zero window straight through with no jerk", () => {
    const raw = prepareSmoothMotionTrajectoryJerk(TRIANGLE, 0);
    assert.equal(raw.end, 2);
    assert.deepEqual(raw.at(0.5), { distance: 0.25, speed: 1, acceleration: 2, jerk: 0 });
    assert.equal(raw.when(4), 2);
    assert.equal(raw.when(0.25), 0.5);
  });
});
