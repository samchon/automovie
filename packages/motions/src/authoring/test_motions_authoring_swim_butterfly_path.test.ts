import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanPosture,
} from "@automovie/motions";
import { strict as assert } from "node:assert";

import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

/**
 * Travel one surface butterfly cycle along two water-relative waypoints.
 *
 * Scenarios:
 * 1. Measure and play the actual V50 cycle through both named waypoints.
 * 2. Keep the published cue times and reject points off the stroke heading.
 * 3. Refuse a pace adjacent to the single measured case.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the measured pace, water-relative waypoint placement and refusal domains.
 * @evidence contracts/development/testing.md#behavioral-verification Measures and prepares the public Base swim, then reads its displayed hip at shuffled times.
 * @evidence contracts/development/testing.md#independent-expectations Chollet et al. (2006), Table 1's V50 mean is 1.73 m/s at 53.3 cycles per minute. At each second the hip moves through the corresponding distance on that line.
 */
export async function test_motions_authoring_swim_butterfly_path(): Promise<void> {
  const body = await humanFixtureBody("m-average");
  const water: number = 0.8;
  const period: number = 60 / 53.3;
  const length: number = 1.73 * period;
  const start: IAutoMovieVector3 = {
    x: 0.4,
    y: water - body.measure.chestDepth / 2,
    z: 2,
  };
  const posture: IAutoMovieMotionHumanPosture = {
    root: start,
    yaw: 0,
    pitch: 90,
    roll: 0,
    joints: body.relaxed,
    limbs: {},
  };
  const hip = body.poseResolution.prepareBones(["hips"]);
  const display = AutoMovieMotionHumanPosture.prepareDisplay(body);
  const shown: IAutoMovieVector3 = hip.map(
    display(posture),
  )[AutoMovieEngineBoneIndex.hips]!.worldPosition;
  const context = motionActionContext(
    body,
    {},
    {
      posture: {
        ...posture,
        root: AutoMovieEngineVector3.add(
          posture.root,
          AutoMovieEngineVector3.subtract(start, shown),
        ),
      },
      base: { kind: "immersed" },
      supports: [],
    },
  );
  const middle: IAutoMovieVector3 = { ...start, z: start.z + length / 2 };
  const end: IAutoMovieVector3 = { ...start, z: start.z + length };
  const input: IAutoMovieMotionHumanBase.IMeasureSwim = {
    stroke: "butterfly",
    water,
    path: [middle, end],
  };
  const measured = AutoMovieMotionHumanBase.measureSwim(context, input);
  assert(measured.success, JSON.stringify(measured));
  assert.equal(measured.cycles, 1);
  assert(nclose(measured.duration, period, 1e-12));

  const phases = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [
      { name: "swim", length: period, fixed: true },
      { name: "settled", length: 0.1, fixed: true },
    ],
  });
  const base = AutoMovieMotionHumanBase.swim(context, {
    ...input,
    phases,
    start: "swim",
    end: "settled",
  });
  const motion = AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base,
    parts: [],
  });
  const poseAt = AutoMovieMotionHumanEvaluator.prepareRead(body, motion);
  for (const [time, expected] of [[period, end], [period / 2, middle], [0, start], [period / 2, middle]] as const)
    assert(vclose(hip.map(display(poseAt(time, [])))[AutoMovieEngineBoneIndex.hips]!.worldPosition, expected, 1e-6),
      `displayed hip at ${time} s`);
  assert(
    nclose(
      base.events.find(({ name }) => name === "armRecovery1")!.time,
      0.728 * period,
      1e-12,
    ),
  );
  assert.equal(base.ends?.kind, "immersed");
  assert.equal(base.contacts.length, 0);

  const offPath = AutoMovieMotionHumanBase.measureSwim(context, {
    ...input,
    path: [{ ...middle, x: middle.x + 0.05 }, end],
  });
  assert(!offPath.success && offPath.axis === "path");
  const adjacent = AutoMovieMotionHumanBase.measureSwim(
    { ...context, tempo: 1 + Number.EPSILON },
    input,
  );
  assert(!adjacent.success && adjacent.axis === "tempo");
}
