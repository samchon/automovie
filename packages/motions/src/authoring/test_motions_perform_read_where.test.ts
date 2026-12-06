import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPerformer,
  IAutoMovieMotionHumanPlaying,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanPerformance,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { captureRefusal } from "../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";

/**
 * Placement locates a refusal by performer, capability and next occurrence.
 *
 * Scenarios:
 *
 * 1. A wave action and wave overlay make the next wave instance 3.
 * 2. A wave anchored as stand follows the one stand id and is instance 2.
 * 3. An unseen bow is instance 1.
 * 4. An unknown performer has a first occurrence under their own id.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the performer, capability and one-based count across actions, overlays, alternate anchors and unknown performers.
 * @evidence contracts/development/testing.md#behavioral-verification Places a chain with a wave action, a stand action and a wave overlay, then reads the typed refusal from placing each distinct last intent.
 * @evidence contracts/development/testing.md#independent-expectations One wave action and one wave overlay precede wave instance 3. One stand id precedes the anchored wave instance 2. Bow is new for actor and wave is new for ghost, so each is instance 1.
 */
export async function test_motions_perform_read_where(): Promise<void> {
  const actor: IAutoMovieMotionHumanPerformer = {
    subject: "actor",
    body: await humanFixtureBody("m-average"),
    at: { x: 0, y: 0, z: 0 },
    yaw: 0,
    proficiency: { type: "level", level: "trained" },
  };
  const wave: IAutoMovieMotionHumanPlaying = {
    name: "wave",
    template: still,
    params: {},
  };
  const prefix: AutoMovieMotionHumanChain = AutoMovieMotionHumanChain.subject(
    "actor",
  )
    .play(wave)
    .play({ name: "stand", template: still, params: {} })
    .over((overlay) => overlay.play(wave));
  const rejectedWave: IAutoMovieMotionHumanPlaying = {
    name: "wave",
    template: bindMissingProp,
    params: {},
  };
  for (const [subject, playing, instance, axis] of [
    ["actor", rejectedWave, 3, "prop"],
    ["actor", { ...rejectedWave, anchor: "stand" }, 2, "prop"],
    ["actor", { ...rejectedWave, name: "bow" }, 1, "prop"],
    ["ghost", rejectedWave, 1, "performer"],
  ] as const) {
    const last: AutoMovieMotionHumanChain = AutoMovieMotionHumanChain.subject(
      subject,
    ).play(playing);
    const error: AutoMovieMotionHumanRefusal | null = captureRefusal(
      AutoMovieMotionHumanRefusal,
      () =>
        new AutoMovieMotionHumanPerformance({
          seed: "read-where",
          performers: [actor],
          composition: { type: "sequence", parts: [prefix.node, last.node] },
        }),
    );
    TestValidator.equals(
      `${subject}.${playing.name} with id ${playing.anchor ?? playing.name}`,
      [error?.performer, error?.act, error?.instance, error?.axis],
      [subject, playing.name, instance, axis],
    );
  }
}

/** Play a one-second entered pose, with no claimed channels when overlaid. */
function still(
  context: IAutoMovieMotionHumanActionContext,
): IAutoMovieMotionHumanPrepared {
  const phases = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [{ name: "still", length: 1, fixed: true }],
  });
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base: AutoMovieMotionHumanBase.entered(context, { phases }),
    parts: [],
    overlay: true,
  });
}

/** Ask the placement to locate a refusal of an undeclared prop. */
function bindMissingProp(
  context: IAutoMovieMotionHumanActionContext,
): IAutoMovieMotionHumanPrepared {
  context.prop("missing");
  throw new Error("Binding an undeclared prop must refuse");
}
