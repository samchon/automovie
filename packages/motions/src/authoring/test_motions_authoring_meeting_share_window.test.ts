import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanMeeting,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionMeeting,
  IAutoMovieMotionMeetingKind,
  IAutoMovieMotionMeetingRole,
  IAutoMoviePose,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanMeeting,
  AutoMovieMotionHumanPosture,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { prepareMotionMeeting } from "../internal/meeting-timing/prepareMotionMeeting";
import {
  prepareStandPosture,
} from "../internal/locomotion/prepareStandPosture";
import { AutoMovieMotionHumanRefusal } from "../law/AutoMovieMotionHumanRefusal";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";

/**
 * `AutoMovieMotionHumanMeeting.share` with a given second keeps the kind's
 * dwell: the roles meet no earlier than `at` and part after `hold`, or after
 * the entry's dwell when no hold is given.
 *
 * Two average men stand 0.6 m apart facing each other, and the initiator's law
 * shares a `fistBump` whose meeting is the performance's own (`motionMeeting`
 * over both roles), from an action started at 0.
 *
 * Scenarios:
 *
 * 1. An authored window from 2 to 2.1 s sets the contact, release and dwell.
 * 2. `at` 2 and no hold: the contact falls at 2 s and lasts the entry's rebound,
 *    between its elite 0.06 s and novice 0.1 s.
 * 3. `at` 0, before the natural contact, and `hold` 0.4: the meeting keeps its
 *    natural contact second (the share without `at`) and parts 0.4 s later.
 * 4. A role whose action starts at 5 s reads a meeting its partner planned from 0
 *    s, whose contact falls before 5 s: it is refused as `participant` on
 *    `roles`, its value the contact's second.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Explains how the authored time and dwell interact with a meeting's natural timing.
 * @evidence contracts/development/testing.md#behavioral-verification Observes returned contact and release instants and an incompatible role entry through the public share command.
 * @evidence contracts/development/testing.md#independent-expectations The authored window and dwell determine their expected timing, and the fist bump's published rebound bounds its default dwell.
 */
export async function test_motions_authoring_meeting_share_window(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  function role(
    name: string,
    subject: string,
    at: IAutoMovieVector3,
    yaw: number,
  ): IAutoMovieMotionMeetingRole {
    const posture: IAutoMovieMotionHumanPosture = prepareStandPosture(body)(
      at,
      yaw,
    );
    const pose: IAutoMoviePose = AutoMovieMotionHumanPosture.prepareDisplay(body)(
      posture,
    );
    return {
      name,
      subject,
      body,
      posture,
      bones: body.poseResolution.resolveMap(pose),
      entry: { posture, pose },
    };
  }
  const initiator: IAutoMovieMotionMeetingRole = role(
    "initiator",
    "a",
    { x: 0, y: 0, z: 0 },
    0,
  );
  const responder: IAutoMovieMotionMeetingRole = role(
    "responder",
    "b",
    { x: 0, y: 0, z: 0.6 },
    180,
  );
  const context: IAutoMovieMotionHumanActionContext<object> =
    motionActionContext(
      body,
      {},
      {
        subject: "a",
        posture: initiator.entry!.posture,
        meeting: (
          kind: IAutoMovieMotionMeetingKind,
          _role: string,
          _partner?: unknown,
          window?: IAutoMovieMotionMeeting.IWindow,
        ): IAutoMovieMotionMeeting =>
          prepareMotionMeeting(kind)([initiator, responder], { start: 0 }, window),
      },
    );
  function share(
    extra: Pick<IAutoMovieMotionHumanMeeting.IShareOrdinary, "time" | "hold" | "window">,
  ): IAutoMovieMotionHumanMeeting.IShared {
    return AutoMovieMotionHumanMeeting.share(context, {
      kind: "fistBump",
      roles: [
        { name: "initiator", subject: "a", side: "right" },
        { name: "responder", subject: "b", side: "right" },
      ],
      ...extra,
    });
  }

  // 1. An authored contact window.
  const held: IAutoMovieMotionHumanMeeting.IShared = share({
    window: { start: 2, end: 2.1 },
  });
  TestValidator.predicate(
    "a given second and hold meet then and part after the hold",
    nclose(held.meeting.instants.stroke, 2, 1e-12) &&
      nclose(held.meeting.instants.relax, 2.1, 1e-12) &&
      nclose(held.time, 2, 1e-12) &&
      nclose(AutoMovieMotionHumanMeeting.dwell(held), 0.1, 1e-12),
  );

  // 2. A given second and the entry's dwell.
  const rebound: IAutoMovieMotionHumanMeeting.IShared = share({ time: 2 });
  const dwell: number =
    rebound.meeting.instants.relax - rebound.meeting.instants.stroke;
  TestValidator.predicate(
    "a given second keeps the entry's rebound",
    nclose(rebound.meeting.instants.stroke, 2, 1e-12) &&
      dwell >= 0.06 - 1e-12 &&
      dwell <= 0.1 + 1e-12,
  );

  // 3. A second before the natural contact.
  const natural: number = share({}).meeting.instants.stroke;
  const early: IAutoMovieMotionHumanMeeting.IShared = share({
    time: 0,
    hold: 0.4,
  });
  TestValidator.predicate(
    "a second before the natural contact keeps the natural one and the hold",
    natural > 0 &&
      nclose(early.meeting.instants.stroke, natural, 1e-12) &&
      nclose(early.meeting.instants.relax, natural + 0.4, 1e-12),
  );

  // 4. A contact before this action starts.
  const late: IAutoMovieMotionHumanActionContext<object> = motionActionContext(
    body,
    {},
    {
      subject: "a",
      posture: initiator.entry!.posture,
      offset: 5,
      meeting: (
        kind: IAutoMovieMotionMeetingKind,
        _role: string,
        _partner?: unknown,
        window?: IAutoMovieMotionMeeting.IWindow,
      ): IAutoMovieMotionMeeting =>
        prepareMotionMeeting(kind)([initiator, responder], { start: 0 }, window),
    },
  );
  let refused: unknown;
  try {
    AutoMovieMotionHumanMeeting.share(late, {
      kind: "fistBump",
      roles: [
        { name: "initiator", subject: "a", side: "right" },
        { name: "responder", subject: "b", side: "right" },
      ],
    });
  } catch (error: unknown) {
    refused = error;
  }
  TestValidator.predicate(
    "a contact before this action starts is refused",
    refused instanceof AutoMovieMotionHumanRefusal &&
      refused.kind === "participant" &&
      refused.axis === "roles" &&
      typeof refused.value === "number" &&
      nclose(refused.value, natural, 1e-12),
  );
}
