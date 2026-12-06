import type {
  IAutoMovieMotionHumanGaze,
  IAutoMovieMotionTarget,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanConversation,
  AutoMovieMotionHumanLook,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";
import { strict as assert } from "node:assert";

import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";

/**
 * A narrow attention window includes its active predecessor, clipped by its
 * release or the next target. Simultaneous cues leave the last one active.
 *
 * Scenarios:
 *
 * 1. A window begins inside a face cue and ends in a quiet gap.
 * 2. A window crosses releases, an aversion and two simultaneous cues.
 * 3. A window starts at the simultaneous cues or ends at a new face cue.
 * 4. A final cue with no release supplies the face time after its onset.
 * 5. The look command and the conversation reader refuse nonfinite
 *    endpoints and an end at or before the start.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios identify active predecessors, releases, ties, and quiet gaps.
 * @evidence contracts/development/testing.md#behavioral-verification Reads the public attention share across a short ordered list of face and point targets.
 * @evidence contracts/development/testing.md#independent-expectations The face seconds are counted directly from the authored start and release instants.
 */
export function test_motions_everyday_conversation_share_range(): void {
  const face: IAutoMovieMotionTarget = {
    kind: "person",
    subject: "a",
    region: "face",
  };
  const away: IAutoMovieMotionTarget = {
    kind: "point",
    at: { x: 0.5, y: 1.6, z: 1 },
    frame: "performer",
  };
  const layers: readonly IAutoMovieMotionHumanGaze.ILayer[] = [
    { target: face, start: 0.5, end: 1.5 },
    { target: away, start: 2 },
    { target: away, start: 3 },
    { target: face, start: 3, end: 3.25 },
    { target: face, start: 4 },
    { target: away, start: 5.5, end: 6 },
    { target: face, start: 10 },
  ];
  for (const [start, end, seconds] of [
    [1, 1.75, 0.5],
    [1, 4.5, 1.25],
    [3, 3.25, 0.25],
    [4.25, 5, 0.75],
    [5.5, 10, 0],
    [11, 12, 1],
  ] as const)
    TestValidator.predicate(
      `face time from ${start} to ${end}`,
      nclose(
        AutoMovieMotionHumanConversation.share({ layers, start, end }),
        seconds / (end - start),
        1e-12,
      ),
    );

  for (const [start, end, axis] of [
    [3, 3, "end"],
    [3, 2.9, "end"],
    [3, Infinity, "end"],
    [-Infinity, 3, "start"],
  ] as const)
    for (const share of [
      AutoMovieMotionHumanConversation.share,
      AutoMovieMotionHumanLook.share,
    ])
      assert.throws(
        () => share({ layers, start, end }),
        (error: unknown): boolean =>
          error instanceof AutoMovieMotionHumanRefusal &&
          error.kind === "parameter" &&
          error.axis === axis,
      );
}
