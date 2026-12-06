import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanTrajectory,
} from "@automovie/interface";

import { humanFixtureBody } from "../../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { nclose } from "../../../../../../tooling/test-runner/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareHumanBalanceCentre } from "../../balance-reading/prepareHumanBalanceCentre";
import { prepareHumanTrajectory } from "./prepareHumanTrajectory";

/** A one-second trajectory at half film frames has 48 knot intervals. */
const INTERVALS: number = 48;

describe("prepareHumanTrajectory", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  // The hips a distance along +Z: the centre lies a fixed offset k ahead.
  const posture = (_: number, along: number): IAutoMovieMotionHumanPosture => ({
    root: { x: 0, y: 0, z: along },
    yaw: 0,
    pitch: 0,
    roll: 0,
    joints: {},
    limbs: {},
  });
  const k: number = prepareHumanBalanceCentre(body)(posture(0, 0)).z;
  // The inverted pendulum's eigenfrequency at 1.34 hip heights (Hof, Gazendam and Sinke 2005).
  const omega: number = Math.sqrt(9.80665 / (1.34 * body.measure.hipHeight));
  // The hips start at 0 and the target is held at 0.3 m over 1 s.
  const props: IAutoMovieMotionHumanTrajectory.IProps = {
    body,
    yaw: 0,
    posture,
    target: (): number => 0.3,
    start: 0,
    end: 1,
    startPosition: 0,
  };
  const trajectory: (seconds: number) => number = prepareHumanTrajectory(props);
  /**
   * Rounding envelope in metres: coordinates below 2 m, 64 rounded terms per
   * segment and knot for rest placement, mass reduction, recurrence and
   * interpolation.
   */
  const rounding: number = 2 * Number.EPSILON * 64 * (body.massModel.segments.length + 1) * (INTERVALS + 1);
  /** The centre relaxing to the target with time constant 1 / omega, as hips. */
  const expected = (t: number): number => 0.3 - k + (k - 0.3) * Math.exp(-omega * t);
  const dt: number = 1 / INTERVALS;
  const decay: number = Math.exp(-omega * dt);

  test("stands the hips at the filtered centre at every knot", () => {
    for (let i: number = 0; i <= INTERVALS; ++i)
      assert.ok(nclose(trajectory(i / INTERVALS), expected(i / INTERVALS), rounding), String(i));
  });

  test("holds its last place past the span and its first before it, bit for bit", () => {
    assert.equal(trajectory(2), trajectory(1));
    assert.equal(trajectory(-1), 0);
  });

  test("keeps both cubic neighbours of a cut inside an interval, holds the cut after it, and reads no target on reads", () => {
    const cut: number = (24 + 0.5) / INTERVALS;
    const read: number[] = [];
    const through = prepareHumanTrajectory(
      {
        ...props,
        target: (seconds: number): number => {
          read.push(seconds);
          return 0.3;
        },
      },
      cut,
    );
    // Knots 0 to 25 are solved: the cut's interval and both its neighbours.
    assert.equal(read.length, 26);
    assert.equal(through(0.8), through(cut));
    assert.equal(through(cut), trajectory(cut));
    assert.equal(through(-1), trajectory(-1));
    assert.equal(read.length, 26);
  });

  test("runs the Catmull-Rom cubic between knots: (a + b)/2 + (ma - mb)/8 halfway", () => {
    const knot = (i: number): number => expected(Math.min(INTERVALS, Math.max(0, i)) / INTERVALS);
    for (const i of [0, 7, INTERVALS - 1]) {
      const ma: number = (knot(i + 1) - knot(i - 1)) / 2;
      const mb: number = (knot(i + 2) - knot(i)) / 2;
      assert.ok(nclose(trajectory((i + 0.5) / INTERVALS), (knot(i) + knot(i + 1)) / 2 + (ma - mb) / 8, rounding), String(i));
    }
  });

  test("holds a moving target at each step's midpoint in the exact recurrence", () => {
    const ramp = prepareHumanTrajectory({ ...props, target: (seconds: number): number => 0.3 * seconds });
    let c: number = k;
    for (let i: number = 1; i <= INTERVALS; ++i) {
      const target: number = 0.3 * (i * dt - dt / 2);
      c = target + (c - target) * decay;
      assert.ok(nclose(ramp(i * dt), c - k, rounding), String(i));
    }
  });

  test("settles the centre on its filter when the hips carry it farther than themselves", () => {
    const gain: number = 1.1;
    const slope: number = gain - 1;
    // Two corrections contract the error by slope squared; the carried
    // prediction adds at most slope |T - k| (1 - decay) a step, a geometric series.
    const tolerance: number = (slope ** 3 * Math.abs(0.3 - k) * (1 - decay)) / (1 - slope ** 2) + rounding;
    const geared = prepareHumanTrajectory({
      ...props,
      posture: (seconds: number, along: number): IAutoMovieMotionHumanPosture => posture(seconds, gain * along),
    });
    for (let i: number = 1; i <= INTERVALS; ++i)
      assert.ok(nclose(gain * geared(i / INTERVALS), expected(i / INTERVALS), tolerance), String(i));
  });

  test("holds an instant-long trajectory at its start", () => {
    const held = prepareHumanTrajectory({ ...props, start: 1, end: 1, startPosition: 0.125 });
    for (const seconds of [0, 1, 2]) assert.ok(nclose(held(seconds), 0.125, rounding), String(seconds));
  });
});
