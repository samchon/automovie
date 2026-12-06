import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanMeeting,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanMeeting,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { captureRefusal } from "../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";

/**
 * A back-to-back meeting requires a distinct role and performer for each back.
 *
 * Scenarios:
 *
 * 1. Two performers assigned `first` refuse on the second role name.
 * 2. One performer assigned both `first` and `second` refuses on the second
 *    subject.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the two invalid cast assignments and their refusal axes.
 * @evidence contracts/development/testing.md#behavioral-verification Calls Meeting.share through the public entry on a stored body. The isolated context requires explicit setup for every meeting read.
 * @evidence contracts/development/testing.md#independent-expectations Varies the role name and performer independently, so each second entry violates exactly one cast constraint.
 */
export async function test_motions_authoring_meeting_share_cast(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
    { subject: "a" },
  );
  const first: IAutoMovieMotionHumanMeeting.IShareRole = {
    name: "first",
    subject: "a",
    side: "right",
  };
  const repeatRole: AutoMovieMotionHumanRefusal | null = captureRefusal(
    AutoMovieMotionHumanRefusal,
    () =>
      AutoMovieMotionHumanMeeting.share(context, {
        kind: "backToBack",
        roles: [first, { ...first, subject: "b" }],
      }),
  );
  TestValidator.predicate(
    "the second use of a role name is refused",
    repeatRole?.kind === "parameter" &&
      repeatRole.axis === "roles[1].name" &&
      repeatRole.value === "first",
  );

  const repeatSubject: AutoMovieMotionHumanRefusal | null = captureRefusal(
    AutoMovieMotionHumanRefusal,
    () =>
      AutoMovieMotionHumanMeeting.share(context, {
        kind: "backToBack",
        roles: [first, { ...first, name: "second" }],
      }),
  );
  TestValidator.predicate(
    "the second use of a performer is refused",
    repeatSubject?.kind === "participant" &&
      repeatSubject.axis === "roles[1].subject" &&
      repeatSubject.value === "a",
  );
}
