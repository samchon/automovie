import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanVariation,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanRepeat,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { preparedMotion } from "../../../../tooling/test-runner/src/support/motions/preparedMotion";

/**
 * A joint orbit reaches both angle sets and returns smoothly to its base.
 *
 * Scenarios:
 *
 * 1. Varied cycles reach both offsets in order, including an orbit-only bone.
 * 2. The neck moves through the first offset and rests at cycle boundaries.
 *
 */
export async function test_motions_authoring_repeat_joint_orbit(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const beneath: IAutoMovieMotionHumanPosture = {
    root: { x: 0, y: 0, z: 0 },
    yaw: 0,
    pitch: 0,
    roll: 0,
    joints: { neck: [3, 1, 0], leftShoulder: [1, 0, 0] },
    limbs: {},
  };
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
    { posture: beneath },
  );
  const phases: IAutoMovieMotionHumanPhases<
    "lead" | "roll" | "hold" | "start" | "end"
  > = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [
      { name: "lead", length: 0.25, fixed: true },
      { name: "roll", length: 3, fixed: true },
      { name: "hold", length: 0.25, fixed: true },
    ],
  });
  const count: number = 3;
  const part: IAutoMovieMotionHumanPreparedPart = AutoMovieMotionHumanRepeat.of(
    context,
    {
      phases,
      stroke: {
        type: "joint",
        angles: { neck: [6, 0, 0] },
        orbit: { neck: [0, 4, 0], leftShoulder: [3, 0, 0] },
      },
      count,
      start: "roll",
      end: "hold",
      envelope: "sine2",
      events: "rollPeak",
    },
  );
  const plan: IAutoMovieMotionHumanPrepared =
    AutoMovieMotionHumanAuthoring.prepare(context, {
      phases,
      base: preparedMotion.part(),
      parts: [part],
    });
  const evaluate: ReturnType<typeof AutoMovieMotionHumanEvaluator.prepareRead> =
    AutoMovieMotionHumanEvaluator.prepareRead(body, plan);
  const read = (t: number): readonly number[] => {
    const joints: IAutoMovieMotionHumanPosture["joints"] = evaluate(
      t,
      [],
      undefined,
      beneath,
    ).joints;
    return [joints.neck![0], joints.neck![1], joints.leftShoulder![0]];
  };
  const draw = (key: string): number =>
    part.variations.find(
      (use: IAutoMovieMotionHumanVariation.IUse): boolean => use.key === key,
    )!.value;
  const periods: number[] = Array.from({ length: count }, (_, n: number) =>
    draw(`repeat.period.${n}`),
  );
  const total: number = periods.reduce((sum, period) => sum + period, 0);
  const start: number = phases.time("roll");
  const end: number = phases.time("hold");
  const epsilon: number = 1e-8; // degrees for poses, seconds for events
  const dt: number = 1e-5; // seconds
  const rateTolerance: number = 0.01; // degrees per second
  const matches = (
    actual: readonly number[],
    expected: readonly number[],
  ): boolean => actual.every((value, i) =>
    nclose(value, expected[i]!, epsilon),
  );
  const joins: number[] = [start];
  for (const [n, period] of periods.entries()) {
    const begin: number = joins[n]!;
    const finish: number =
      n === count - 1 ? end : begin + ((end - start) * period) / total;
    joins.push(finish);
    const span: number = finish - begin;
    const opposite: number = begin + 0.25 * span;
    const first: number = begin + 0.5 * span;
    const second: number = begin + 0.75 * span;
    const amplitude: number =
      (1 - Math.abs(draw(`repeat.amplitude.${n}`) - 1)) *
      Math.sin((Math.PI * (n + 0.5)) / count) ** 2;
    TestValidator.predicate(
      `cycle ${n + 1} passes both offsets a quarter cycle apart`,
      matches(read(opposite), [3, 1 - 4 * amplitude, 1 - 3 * amplitude]) &&
        matches(read(first), [3 + 6 * amplitude, 1, 1]) &&
        matches(read(second), [3, 1 + 4 * amplitude, 1 + 3 * amplitude]),
    );
    TestValidator.predicate(
      `cycle ${n + 1} names and moves through its midcycle offset`,
      part.events[n]?.name === `rollPeak${n + 1}` &&
        nclose(part.events[n]!.time, first, epsilon) &&
        (read(first + dt)[1]! - read(first - dt)[1]!) / (2 * dt) > rateTolerance,
    );
  }
  for (const [n, time] of joins.entries()) {
    const at: readonly number[] = read(time);
    const before: readonly number[] = read(time - dt);
    const after: readonly number[] = read(time + dt);
    TestValidator.predicate(
      `boundary ${n + 1} restores the underlying pose at zero rate`,
      matches(at, [3, 1, 1]) &&
        at.every(
          (value: number, i: number): boolean =>
            nclose((value - before[i]!) / dt, 0, rateTolerance) &&
            nclose((after[i]! - value) / dt, 0, rateTolerance),
        ),
    );
  }
}
