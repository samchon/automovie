import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieMotionEntityReader,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanMeeting,
  IAutoMovieMotionHumanPlacedAction,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionMeeting,
  IAutoMovieMotionMeetingKind,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieMotionHumanPhases } from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { AutoMovieMotionHumanMeeting } from "./AutoMovieMotionHumanMeeting";
import {
  prepareStandPosture,
} from "../internal/locomotion/prepareStandPosture";
import { AutoMovieMotionHumanRefusal } from "../law/AutoMovieMotionHumanRefusal";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { preparedMotion } from "../../../../tooling/test-runner/src/support/motions/preparedMotion";
import { qclose } from "../../../../tooling/test-runner/src/support/numeric/qclose";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

/**
 * `AutoMovieMotionHumanMeeting.share` gives every role the context's meeting
 * with each contact's frame and the meeting second; `wait` times a partner's
 * event.
 *
 * Scenarios:
 *
 * 1. The `handover` entry's kind, named by the kind and both roles' hands, with
 *    the acting performer's role and the partner's, is passed to the
 *    context's meeting. Each role's frame stands at its contact taken from the
 *    meeting's frame (origin (1, 0, 2), heading 30°) into the world. A contact
 *    without a normal faces the heading; one whose local normal is +X turns
 *    +Y onto +X turned by the heading, `(cos 30°, 0, -sin 30°)`. The meeting's
 *    stroke at film 5.5 reads 1.5 s into an action started at 4.
 * 2. A meeting the acting performer plays no role in is refused as `participant`
 *    on `roles`.
 * 3. `wait` on a partner whose `release` event falls at share 0.5 of a 2 s plan
 *    started at film 3 returns 4 + 0.25 - 4 = 0.25 s with a 0.25 s delay; an
 *    unknown event is refused as `participant` on `partner`.
 * 4. `cue` gives a part carrying one cue at the instant and writing nothing;
 *    `wait` on a horse whose plan names `leftForeTouchdown3` at film 6 returns
 *    6 + 0.1 - 4; an instant the plan lacks is refused.
 */
export async function test_motions_authoring_meeting_share(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const rest: IAutoMovieMotionHumanPosture = prepareStandPosture(body)(
    { x: 0, y: 0, z: 0 },
    0,
  );
  const asked: string[] = [];
  const meeting: IAutoMovieMotionMeeting = {
    kind: "handover",
    frame: { origin: { x: 1, y: 0, z: 2 }, yaw: 30 },
    contacts: {
      giver: { x: 0, y: 1, z: 0.4 },
      receiver: { x: 0, y: 1, z: 0.5 },
    },
    normals: { receiver: { x: 1, y: 0, z: 0 } },
    instants: { ready: 5, stroke: 5.5, relax: 6 },
    roles: [
      { name: "giver", subject: "a" },
      { name: "receiver", subject: "b" },
    ],
    solid: true,
  } as IAutoMovieMotionMeeting;
  const partner: IAutoMovieMotionHumanPlacedAction = {
    subject: "b",
    name: "give",
    family: "give",
    params: {},
    offset: 3,
    entryTime: 3,
    end: 5,
    motion: {
      ...preparedMotion.part(),
      end: 2,
      interrupts: {},
      events: [{ name: "release", time: 1 }],
    },
  };
  const context: IAutoMovieMotionHumanActionContext<object> = {
    ...motionActionContext(body, {}, { subject: "a", posture: rest }),
    offset: 4,
    meeting: (
      kind: IAutoMovieMotionMeetingKind,
      role: string,
      partner?:
        | IAutoMovieMotionHumanActionContext.IPartner
        | readonly IAutoMovieMotionHumanActionContext.IPartner[],
    ): IAutoMovieMotionMeeting => {
      const partners: readonly IAutoMovieMotionHumanActionContext.IPartner[] =
        partner === undefined ? [] : "subject" in partner ? [partner] : partner;
      asked.push(
        `${kind.name}:${kind.roles.join("+")}:${role}:${partners.map((p: IAutoMovieMotionHumanActionContext.IPartner): string => `${p.role}=${p.subject}`).join(",")}`,
      );
      return meeting;
    },
    action: (anchor: string): IAutoMovieMotionHumanPlacedAction => {
      if (anchor !== "give-1") throw new Error(`no anchor ${anchor}`);
      return partner;
    },
  };

  // 1. Share.
  const shared: IAutoMovieMotionHumanMeeting.IShared =
    AutoMovieMotionHumanMeeting.share(context, {
      kind: "handover",
      roles: [
        { name: "giver", subject: "a", side: "right" },
        { name: "receiver", subject: "b", side: "right" },
      ],
    });
  const heading: IAutoMovieQuaternion = AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(
    30,
  );
  const yaw: number = Math.PI / 6;
  const up: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    shared.frames.receiver!.rotation,
    { x: 0, y: 1, z: 0 },
  );
  TestValidator.predicate(
    "shared meeting, frames and second",
    asked[0] ===
      "handover:giver=right,receiver=right:giver+receiver:giver:receiver=b" &&
      qclose(shared.frames.giver!.rotation, heading, 1e-12) &&
      vclose(
        shared.frames.giver!.position,
        { x: 1 + 0.4 * Math.sin(yaw), y: 1, z: 2 + 0.4 * Math.cos(yaw) },
        1e-12,
      ) &&
      vclose(up, { x: Math.cos(yaw), y: 0, z: -Math.sin(yaw) }, 1e-12) &&
      nclose(shared.time, 1.5, 1e-12),
  );

  // 2. Not a role.
  TestValidator.predicate(
    "no role for the acting performer is refused",
    refusedOn("roles", (): unknown =>
      AutoMovieMotionHumanMeeting.share(context, {
        kind: "handover",
        roles: [
          { name: "giver", subject: "c", side: "right" },
          { name: "receiver", subject: "b", side: "right" },
        ],
      }),
    ),
  );

  // 3. Wait.
  TestValidator.predicate(
    "wait on the partner's release",
    nclose(
      AutoMovieMotionHumanMeeting.wait(context, {
        partner: "give-1",
        event: "release",
        delay: 0.25,
      }),
      0.25,
      1e-12,
    ),
  );
  TestValidator.predicate(
    "an unknown event is refused",
    refusedOn("partner", (): unknown =>
      AutoMovieMotionHumanMeeting.wait(context, {
        partner: "give-1",
        event: "grasp",
        delay: 0,
      }),
    ),
  );

  // 4. A cue to an entity, and waiting on an entity's instant.
  const cued: IAutoMovieMotionHumanPreparedPart =
    AutoMovieMotionHumanMeeting.cue(context, {
      phases: AutoMovieMotionHumanPhases.of(context, {
        approach: { type: "at", time: 1.25 },
      }),
      entity: "horse",
      name: "legAid",
      at: "contact",
    });
  TestValidator.predicate(
    "a cue part carries the cue and writes nothing",
    cued.tracks.length === 0 &&
      cued.cues?.length === 1 &&
      cued.cues[0]!.entity === "horse" &&
      cued.cues[0]!.name === "legAid" &&
      cued.cues[0]!.time === 1.25,
  );
  const riding: IAutoMovieMotionHumanActionContext<object> = {
    ...context,
    entity: (id: string): IAutoMovieMotionEntityReader => {
      if (id !== "horse") throw new Error(`no entity ${id}`);
      return {
        instant: (name: string): number | undefined =>
          name === "leftForeTouchdown3" ? 6 : undefined,
      } as unknown as IAutoMovieMotionEntityReader;
    },
  };
  TestValidator.predicate(
    "wait on an entity's instant",
    nclose(
      AutoMovieMotionHumanMeeting.wait(riding, {
        partner: "horse",
        event: "leftForeTouchdown3",
        delay: 0.1,
      }),
      6 + 0.1 - 4,
      1e-12,
    ) &&
      refusedOn("partner", (): unknown =>
        AutoMovieMotionHumanMeeting.wait(riding, {
          partner: "horse",
          event: "rightHindTouchdown9",
          delay: 0,
        }),
      ),
  );
}

function refusedOn(axis: string, run: () => unknown): boolean {
  try {
    run();
    return false;
  } catch (error: unknown) {
    return (
      error instanceof AutoMovieMotionHumanRefusal &&
      error.kind === "participant" &&
      error.axis === axis
    );
  }
}
