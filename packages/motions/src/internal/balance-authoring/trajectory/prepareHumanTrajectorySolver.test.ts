import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanTrajectory,
} from "@automovie/interface";

import { humanFixtureBody } from "../../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { nclose } from "../../../../../../tooling/test-runner/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareHumanBalanceCentre } from "../../balance-reading/prepareHumanBalanceCentre";
import type { IHumanTrajectorySpan } from "./IHumanTrajectorySpan";
import { prepareHumanTrajectory } from "./prepareHumanTrajectory";
import { prepareHumanTrajectorySolver } from "./prepareHumanTrajectorySolver";

/** A one-second trajectory at half film frames has 48 knot intervals. */
const INTERVALS: number = 48;

describe("prepareHumanTrajectorySolver", async () => {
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
  const solver = prepareHumanTrajectorySolver(body, 0);
  /** The span with a posture that logs each timed frame and each hip fit read from it. */
  const logged = (frames: number[], samples: number[]): IHumanTrajectorySpan => ({
    ...props,
    posture: (seconds: number) => {
      frames.push(seconds);
      return (along: number): IAutoMovieMotionHumanPosture => {
        samples.push(seconds);
        return posture(seconds, along);
      };
    },
  });

  test("binds the entry and the final key once for the endpoint fits and their verification", () => {
    const frames: number[] = [];
    const samples: number[] = [];
    assert.ok(nclose(solver.end(logged(frames, samples)), expected(1), rounding));
    assert.deepEqual(frames, [0, 1]);
    assert.deepEqual(samples, [0, 1, 1, 1]);
  });

  test("shares one timed frame across both hip fits at each knot, with no fit at playback", () => {
    const frames: number[] = [];
    const samples: number[] = [];
    const bound = solver.prepare(logged(frames, samples));
    for (const seconds of [1, 0.185, 0, 0.75, 0.185]) assert.ok(nclose(bound(seconds), trajectory(seconds), rounding));
    assert.equal(frames.length, INTERVALS + 1);
    assert.equal(samples.length, 2 * INTERVALS + 1);
    assert.equal(frames[0], 0);
    assert.equal(samples[0], 0);
    for (const [index, seconds] of frames.slice(1).entries()) {
      assert.equal(samples[2 * index + 1], seconds);
      assert.equal(samples[2 * index + 2], seconds);
    }
  });

  test("keeps the original continuation when a fixed posture cannot reach the endpoint", () => {
    const fixed: IAutoMovieMotionHumanTrajectory.IProps = {
      ...props,
      posture: (seconds: number): IAutoMovieMotionHumanPosture => posture(seconds, 0),
    };
    assert.equal(solver.end({ ...fixed, posture: () => () => posture(0, 0) }), prepareHumanTrajectory(fixed)(fixed.end));
  });
});
