import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanPose,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { preparedCurve } from "../../../../tooling/test-runner/src/support/motions/preparedCurve";
import { preparedMotion } from "../../../../tooling/test-runner/src/support/motions/preparedMotion";

/**
 * A prepared pose addition opens and closes smoothly over a held base.
 *
 * Scenarios:
 *
 * 1. The neck holds 20 degrees before and after the window and 30 on its
 *    plateau. Its two quarter-second ramps are monotonic and approach each
 *    corner at zero rate.
 * 2. A zero-weight addition preserves every sampled base angle. Reading the
 *    same motion at shuffled and repeated times preserves each result.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name monotonicity, exact ends, identity, continuity, stage order and determinism.
 * @evidence contracts/development/testing.md#behavioral-verification Composes acts from probe parts and samples their plans' postures over the action.
 * @evidence contracts/development/testing.md#independent-expectations The exact values are the probes' own numbers at weights 0 and 1; continuity follows from the minimum-jerk ramp's zero rate at both ends; orders are compared against one another.
 */
export async function test_motions_authoring_act_influence(): Promise<void> {
  const body = await humanFixtureBody("m-average");
  const context = motionActionContext(body, {});
  const phases = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [
      { name: "wait", length: 0.5, fixed: true },
      { name: "move", length: 1, fixed: true },
      { name: "rest", length: 0.5, fixed: true },
    ],
  });
  const base = preparedMotion.part({
    tracks: [
      {
        type: "joint",
        bone: "neck",
        start: 0,
        end: 2,
        blend: "replace",
        angles: preparedCurve.held(20, 0, 0),
      },
    ],
  });
  function neck(peak: number) {
    const added = AutoMovieMotionHumanPose.add(context, {
      phases,
      start: "move",
      end: "rest",
      rise: 0.25,
      fall: 0.25,
      peak,
      angles: { neck: [10, 0, 0] },
    });
    const motion = AutoMovieMotionHumanAuthoring.prepare(context, {
      phases,
      base,
      parts: [added],
    });
    const read = AutoMovieMotionHumanEvaluator.prepareRead(body, motion);
    return (time: number) => read(time, []).joints.neck![0];
  }
  const moving = neck(1);
  const quiet = neck(0);
  let previous = moving(0);
  for (let i = 0; i < 960; ++i) {
    const time = i / 480;
    const value = moving(time);
    TestValidator.predicate(
      "zero influence preserves the base",
      nclose(quiet(time), 20, 1e-9),
    );
    if (time <= 0.5 || time >= 1.5)
      TestValidator.predicate("outside the window the base holds", nclose(value, 20, 1e-9));
    else if (time >= 0.75 && time <= 1.25)
      TestValidator.predicate("the full addition holds on the plateau", nclose(value, 30, 1e-9));
    else
      TestValidator.predicate("each ramp is monotonic",
        time < 0.75 ? value >= previous - 1e-9 : value <= previous + 1e-9);
    previous = value;
  }
  const h = 2.5e-6;
  for (const time of [0.5, 0.75, 1.25, 1.5])
    for (const side of [-1, 1])
      TestValidator.predicate("the neck reaches each corner at zero rate",
        Math.abs(moving(time + side * h) - moving(time)) / h < 0.04);
  const times = [0.57, 0.83, 1.32, 0.5, 1.5];
  const forward = times.map(moving);
  for (const index of [2, 0, 4, 3, 1, 0, 2])
    TestValidator.equals("sampling order preserves the angle", moving(times[index]!), forward[index]);
}
