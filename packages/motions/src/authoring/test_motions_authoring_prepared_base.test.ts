import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanPhases,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

/**
 * A prepared act with only an entered base holds the entry root and its plants.
 *
 * Scenarios:
 *
 * 1. At the middle of the one-second steady phase, the root is still at the
 *    entry position.
 * 2. The prepared act records steady as its decisive event and keeps both
 *    plant contacts.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the midpoint root, decisive event and two plant contacts of a base-only act.
 * @evidence contracts/development/testing.md#behavioral-verification Prepares a steady act with the entered base and no parts, reads its posture through the evaluator and inspects the act's events and contact windows.
 * @evidence contracts/development/testing.md#independent-expectations The initial standing posture supplies the unchanged root, checked within one micrometre. The phase name and the two standing foot plants determine the expected metadata.
 */
export async function test_motions_authoring_prepared_base(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
  );
  const phases: IAutoMovieMotionHumanPhases<string> =
    AutoMovieMotionHumanPhases.sequence(context, {
      phases: [{ name: "steady", length: 1, fixed: true }],
    });
  const base: IAutoMovieMotionHumanPreparedPart =
    AutoMovieMotionHumanBase.entered(context, { phases });
  const motion: IAutoMovieMotionHumanPrepared =
    AutoMovieMotionHumanAuthoring.prepare(context, {
      base,
      phases,
      parts: [],
      decisive: "steady",
    });
  const read: ReturnType<typeof AutoMovieMotionHumanEvaluator.prepareRead> =
    AutoMovieMotionHumanEvaluator.prepareRead(body, motion);
  TestValidator.predicate(
    "the steady root stays at its entry position",
    vclose(read(0.5, []).root, context.entry.posture.root, 1e-6),
  );
  TestValidator.predicate(
    "the act retains its decisive event and two plant contacts",
    motion.decisive === "steady" &&
      motion.events.some((event) => event.name === "steady") &&
      motion.contacts.length === 2 &&
      motion.contacts.every((contact) => contact.kind === "plant"),
  );
}
