import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanLimits,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanBody,
  AutoMovieMotionHumanLimits,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { captureRefusal } from "../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";

/**
 * Pins joint narrowing from the command through the prepared motion and body.
 *
 * Scenarios:
 *
 * 1. Fixed phases of 0.5, 1 and 0.5 s bound the middle half of elbow flexion.
 * 2. The full joint range and an instantaneous window are admitted.
 * 3. Composition carries the same limit without adding tracks or events.
 * 4. Either wider endpoint, an empty twist and a reversed window are refused.
 * 5. Repeating a request yields the same limit or refusal.
 * 6. Narrowing keeps the body's measure and starts from its original rig.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the carried limit, accepted boundaries, refusal conditions, determinism and body narrowing.
 * @evidence contracts/development/testing.md#behavioral-verification Uses the package exports on a stored body and composes the part with the entry base.
 * @evidence contracts/development/testing.md#independent-expectations The stored forearm has no rig constraint. The default elbow flexion is 0 to 150 degrees, giving quartiles of 37.5 and 112.5 degrees. Phase sums give the window from 0.5 to 1.5 seconds.
 */
export async function test_motions_authoring_limits_narrow(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
  );
  const phases: IAutoMovieMotionHumanPhases<Instant> =
    AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        { name: "a", length: 0.5, fixed: true, event: false },
        { name: "b", length: 1, fixed: true, event: false },
        { name: "c", length: 0.5, fixed: true, event: false },
      ],
    });
  const own: IAutoMovieMotionHumanLimits.IJoint = {
    flexion: { minimum: 0, maximum: 150 },
    abduction: { minimum: 0, maximum: 0 },
    twist: { minimum: -90, maximum: 90 },
  };
  const middle: IAutoMovieMotionHumanLimits.IJoint = {
    ...own,
    flexion: { minimum: 37.5, maximum: 112.5 },
  };

  /** Use the same occurrence and phases for each requested joint window. */
  function narrow(
    joint: IAutoMovieMotionHumanLimits.IJoint,
    start: Instant = "b",
    end: Instant = "c",
  ): IAutoMovieMotionHumanPreparedPart {
    return AutoMovieMotionHumanLimits.narrow(context, {
      phases,
      joints: { leftLowerArm: joint },
      start,
      end,
    });
  }

  const part: IAutoMovieMotionHumanPreparedPart = narrow(middle);
  TestValidator.equals("one limit from 0.5 to 1.5 s", part.limits, [
    { start: 0.5, end: 1.5, joints: { leftLowerArm: middle } },
  ]);
  TestValidator.equals(
    "the limit writes no motion or report entries",
    [
      part.tracks.length,
      part.inputs.length,
      part.events.length,
      part.contacts.length,
      part.claims.length,
      part.defaults.length,
      part.variations.length,
      part.modifiers?.length ?? 0,
    ],
    [0, 0, 0, 0, 0, 0, 0, 0],
  );
  TestValidator.equals("the full body range is accepted", narrow(own).limits, [
    { start: 0.5, end: 1.5, joints: { leftLowerArm: own } },
  ]);
  TestValidator.equals(
    "one instant is accepted",
    narrow(own, "b", "b").limits,
    [{ start: 0.5, end: 0.5, joints: { leftLowerArm: own } }],
  );

  const base: IAutoMovieMotionHumanPreparedPart =
    AutoMovieMotionHumanBase.entered(context, { phases });
  const motion: IAutoMovieMotionHumanPrepared =
    AutoMovieMotionHumanAuthoring.prepare(context, {
      phases,
      base,
      parts: [part],
    });
  TestValidator.equals(
    "the prepared motion carries the same limit",
    motion.limits,
    part.limits,
  );

  /** Capture only the command's typed refusal. */
  function refused(task: () => unknown): AutoMovieMotionHumanRefusal | null {
    return captureRefusal(AutoMovieMotionHumanRefusal, task);
  }

  const wider: AutoMovieMotionHumanRefusal | null = refused(() =>
    narrow({ ...own, flexion: { minimum: 0, maximum: 150 + 1e-6 } }),
  );
  const lower: AutoMovieMotionHumanRefusal | null = refused(() =>
    narrow({ ...own, flexion: { minimum: -1e-6, maximum: 150 } }),
  );
  const empty: AutoMovieMotionHumanRefusal | null = refused(() =>
    narrow({ ...own, twist: { minimum: 10, maximum: -10 } }),
  );
  const reversed: AutoMovieMotionHumanRefusal | null = refused(() =>
    narrow(middle, "c", "b"),
  );
  TestValidator.equals(
    "refused parameter axes",
    [
      [wider?.kind, wider?.axis],
      [lower?.kind, lower?.axis],
      [empty?.kind, empty?.axis],
      [reversed?.kind, reversed?.axis],
    ],
    [
      ["parameter", "joints.leftLowerArm.flexion"],
      ["parameter", "joints.leftLowerArm.flexion"],
      ["parameter", "joints.leftLowerArm.twist"],
      ["parameter", "to"],
    ],
  );
  TestValidator.equals(
    "widening reports the uncast flexion range",
    wider?.feasible,
    {
      kind: "range",
      minimum: 0,
      maximum: 150,
      unit: "degrees",
    },
  );
  TestValidator.equals(
    "the same window gives the same part",
    narrow(middle),
    part,
  );
  TestValidator.equals(
    "the same reversed window gives the same axis",
    refused(() => narrow(middle, "c", "b"))?.axis,
    reversed?.axis,
  );

  const narrowed: IAutoMovieMotionHumanBody = AutoMovieMotionHumanBody.narrow(
    body,
    {
      leftLowerArm: middle,
    },
  );
  const before: IAutoMovieMotionHumanLimits =
    AutoMovieMotionHumanLimits.of(context);
  const read: IAutoMovieMotionHumanLimits = AutoMovieMotionHumanLimits.of({
    ...context,
    body: narrowed,
  });
  TestValidator.equals(
    "only the requested joint's range changes",
    read.joints,
    {
      ...before.joints,
      leftLowerArm: middle,
    },
  );
  const again: IAutoMovieMotionHumanBody = AutoMovieMotionHumanBody.narrow(
    narrowed,
    {
      rightLowerArm: middle,
    },
  );
  TestValidator.equals(
    "another narrowing starts from the original ranges",
    AutoMovieMotionHumanLimits.of({ ...context, body: again }).joints,
    { ...before.joints, rightLowerArm: middle },
  );
  TestValidator.predicate(
    "the measure and source are retained",
    narrowed.measure === body.measure &&
      again.source === body &&
      AutoMovieMotionHumanBody.narrow(narrowed, {}) === body,
  );
}

/** The fixed phase boundaries used by the narrowing requests. */
type Instant = "a" | "b" | "c" | "start" | "end";
