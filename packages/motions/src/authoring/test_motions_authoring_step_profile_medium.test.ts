import { AutoMovieEngineAir, AutoMovieEngineGravity } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanStep,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanStep,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";

/**
 * Step measures and places the same profile and medium schedules.
 *
 * Scenarios:
 *
 * 1. The age-75 profile publishes its cohort parameters and reuses its clock
 *    when placed twice. The age-90 request returns a profile refusal.
 * 2. At identical route distance, greater water depth produces more steps.
 *    A depth above the shoulder returns a typed refusal.
 * 3. A headwind adds the force angle to the gait at full influence.
 */
export async function test_motions_authoring_step_profile_medium(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
  );
  const path: readonly IAutoMovieVector3[] = [{ x: 0, y: 0, z: 6 }];
  const route: IAutoMovieMotionHumanStep.IMeasureLocomote = {
    mode: "walk",
    path,
  };
  const profiled: IAutoMovieMotionHumanStep.IMeasureLocomote = {
    ...route,
    profile: { kind: "elderly", age: 75 },
  };
  const prepared = AutoMovieMotionHumanStep.prepareLocomote(context, profiled);
  const measured = AutoMovieMotionHumanStep.measureLocomote(context, profiled);
  const phases = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [
      { name: "wait", length: 0.5, fixed: true },
      { name: "move", length: prepared.end + 0.1, fixed: true },
      { name: "settle", length: 1, fixed: true },
    ],
  });
  const place = () => prepared.place({ phases, start: "move", end: "settle" });
  const first = place();
  const replay = place();
  TestValidator.equals("the cohort reports its measured means", first.variations.some(({ key, value }) =>
    key === "variation.profile.step" && nclose(value, 0.5169, 1e-9),
  ) && first.variations.some(({ key, value }) =>
    key === "variation.profile.cadence" && nclose(value, 104.47, 1e-9),
  ), true);
  TestValidator.equals(
    "measure uses the same duration as preparation",
    measured.success && nclose(measured.duration, prepared.end, 1e-9),
    true,
  );
  TestValidator.equals("repeated placement keeps the landing seconds", first.events.every((event, index) => {
    const repeated = replay.events[index];
    return repeated !== undefined && repeated.name === event.name && nclose(repeated.time, event.time, 1e-9);
  }), true);

  const outside = AutoMovieMotionHumanStep.measureLocomote(context, {
    ...route,
    profile: { kind: "elderly", age: 90 },
  });
  TestValidator.equals(
    "the cohort's upper age is exclusive",
    outside.success ? null : outside.axis,
    "age",
  );

  const shallow = AutoMovieMotionHumanStep.measureLocomote(context, {
    ...route,
    medium: [{ type: "water", depth: 0.15 }],
  });
  const deep = AutoMovieMotionHumanStep.measureLocomote(context, {
    ...route,
    medium: [{ type: "water", depth: 1.2 }],
  });
  TestValidator.equals("deeper wading shortens the step and lengthens the schedule", shallow.success && deep.success &&
    deep.footfalls.length > shallow.footfalls.length && deep.duration > shallow.duration, true);
  const tooDeep = AutoMovieMotionHumanStep.measureLocomote(context, {
    ...route,
    medium: [{ type: "water", depth: body.measure.shoulderHeight + 0.001 }],
  });
  TestValidator.equals(
    "depth above the shoulder is refused",
    tooDeep.success ? null : tooDeep.axis,
    "medium.depth",
  );

  const airSpeed: number = 6;
  const straight: IAutoMovieMotionHumanStep.IMeasureLocomote = {
    ...route,
    facing: { type: "yaw", yaw: 0 },
    turn: "step",
  };
  const calm = AutoMovieMotionHumanStep.prepareLocomote(context, straight);
  const windy = AutoMovieMotionHumanStep.prepareLocomote(context, {
    ...straight,
    medium: [{ type: "wind", velocity: { x: 0, y: 0, z: -airSpeed } }],
  });
  const clock = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [
      { name: "walk", length: calm.end + 0.1, fixed: true },
      { name: "hold", length: 1, fixed: true },
    ],
  });
  function pitch(gait: IAutoMovieMotionHumanStep.IPreparedLocomotion): number {
    const base = gait.place({ phases: clock, start: "walk", end: "hold" });
    const motion = AutoMovieMotionHumanAuthoring.prepare(context, {
      phases: clock,
      base,
      parts: [],
    });
    return AutoMovieMotionHumanEvaluator.prepareRead(body, motion)(
      calm.end / 2,
      [],
      undefined,
      context.entry.posture,
    ).pitch;
  }
  const g: number = AutoMovieEngineGravity.STANDARD;
  const speed: number = Math.sqrt(g * body.measure.hipHeight / 4);
  const area: number = (body.measure.shoulderHeight - body.measure.hipHeight) * body.measure.shoulderHalfWidth * 2;
  const force: number = AutoMovieEngineAir.DENSITY * area * 1.28 * (speed + airSpeed) ** 2 / 2;
  const expected: number = Math.atan(force / (body.massModel.mass * g)) * 180 / Math.PI;
  TestValidator.equals(
    "headwind pitch follows the drag-to-weight angle",
    nclose(pitch(windy) - pitch(calm), expected, 1e-6),
    true,
  );
}
