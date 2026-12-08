import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanMeeting,
  IAutoMovieMotionMeeting,
  IAutoMovieMotionMeetingKind,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import {
  prepareHumanMeetingTabletop,
} from "../material-contact/geometry/prepareHumanMeetingTabletop";
import { prepareHumanFramePoint } from "../reference-frames/prepareHumanFramePoint";
import { HUMAN_MEETING_KINDS } from "./HUMAN_MEETING_KINDS";
import { motionHumanMeetingKind } from "./motionHumanMeetingKind";
import { prepareHumanMeetingClaspRotation } from "./prepareHumanMeetingClaspRotation";
import { prepareHumanMeetingUpRotation } from "./prepareHumanMeetingUpRotation";

/** Resolve the shared meeting geometry independently of the asking role. */
export function prepareHumanMeetingShare(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanMeeting.IShare,
): IAutoMovieMotionHumanMeeting.IShared {
  const own: number = props.roles.findIndex(
    (role: IAutoMovieMotionHumanMeeting.IShareRole): boolean =>
      role.subject === context.subject,
  );
  if (own === -1)
    throw new AutoMovieMotionHumanRefusal({
      kind: "participant",
      axis: "roles",
      value: props.roles,
      reason: `no role of the meeting is played by ${context.subject}`,
      fix: "give the acting performer one of the meeting's roles",
    });
  const names: Set<string> = new Set();
  const subjects: Set<string> = new Set();
  props.roles.forEach(
    (role: IAutoMovieMotionHumanMeeting.IShareRole, index: number): void => {
      if (names.has(role.name))
        throw new AutoMovieMotionHumanRefusal({
          kind: "parameter",
          axis: `roles[${index}].name`,
          value: role.name,
          reason: `the meeting already has a role named "${role.name}"`,
          fix: "give each meeting role once",
        });
      if (subjects.has(role.subject))
        throw new AutoMovieMotionHumanRefusal({
          kind: "participant",
          axis: `roles[${index}].subject`,
          value: role.subject,
          reason: `${role.subject} already plays a role in the meeting`,
          fix: "name a different performer for each role",
        });
      names.add(role.name);
      subjects.add(role.subject);
    },
  );
  const partners: IAutoMovieMotionHumanActionContext.IPartner[] = props.roles
    .filter(
      (_: IAutoMovieMotionHumanMeeting.IShareRole, i: number): boolean =>
        i !== own,
    )
    .map(
      (
        role: IAutoMovieMotionHumanMeeting.IShareRole,
      ): IAutoMovieMotionHumanActionContext.IPartner => ({
        role: role.name,
        subject: role.subject,
      }),
    );
  const entry: IAutoMovieMotionHumanMeeting.IKind = HUMAN_MEETING_KINDS[props.kind];
  const window: IAutoMovieMotionMeeting.IWindow | undefined =
    props.kind === "armWrestle" ? undefined : props.window;
  const time: number | undefined = window?.start ?? props.time;
  const hold: number | undefined =
    window?.start !== undefined && window.end !== undefined
      ? window.end - window.start
      : props.hold;
  const declared: IAutoMovieMotionMeetingKind = motionHumanMeetingKind(
    context,
    entry,
    hold === undefined ? props : { ...props, hold },
  );
  const kind: IAutoMovieMotionMeetingKind =
    props.kind === "armWrestle"
      ? prepareHumanMeetingTabletop(context, props, declared)
      : declared;
  let meeting: IAutoMovieMotionMeeting;
  try {
    // A given second only starts the meeting (the window's `from`); the
    // kind's timing parts the roles after its dwell, the given hold or the
    // entry's. A window `to` would overwrite that dwell with the second the
    // contact is left.
    meeting = context.meeting(
      kind,
      props.roles[own]!.name,
      partners,
      time === undefined ? undefined : { start: time },
    );
  } catch (error: unknown) {
    if (error instanceof AutoMovieMotionHumanRefusal || !(error instanceof Error))
      throw error;
    // The context throws a plain error for a performer it cannot find; the
    // role that names it is the input at fault. Any other failure is not a
    // role's and propagates unchanged.
    const message: string = error.message;
    // The subject as a whole word, so a short id never matches inside
    // another word of an unrelated message.
    const index: number = props.roles.findIndex(
      (role: IAutoMovieMotionHumanMeeting.IShareRole): boolean =>
        new RegExp(
          `(^|[^\\w-])${role.subject.replace(/[.*+?^${}()|[\]\\]/gu, "\\$&")}($|[^\\w-])`,
          "u",
        ).test(message),
    );
    if (index === -1) throw error;
    const role: IAutoMovieMotionHumanMeeting.IShareRole = props.roles[index]!;
    throw new AutoMovieMotionHumanRefusal({
      kind: "participant",
      axis: `roles[${index}].subject`,
      value: role.subject,
      reason: `the meeting's role "${role.name}" names ${role.subject}, whom the performance cannot read: ${message}`,
      fix: "name a performer of this performance in each of the meeting's roles",
    });
  }
  // A role reads the meeting its partner planned at the partner's own
  // start; a contact that falls before this action starts cannot be met by
  // it.
  if (meeting.instants.stroke < context.offset)
    throw new AutoMovieMotionHumanRefusal({
      kind: "participant",
      axis: "roles",
      value: meeting.instants.stroke,
      feasible: {
        kind: "range",
        minimum: context.offset,
        maximum: null,
        unit: "s",
      },
      reason: `the ${props.kind}'s contact falls at ${meeting.instants.stroke.toFixed(3)} s, as its partner planned it, ${(context.offset - meeting.instants.stroke).toFixed(3)} s before ${context.subject}'s action starts at ${context.offset.toFixed(3)} s`,
      fix: "start this action earlier, or have the partner's action wait for it (sync it on this performer's preceding action)",
    });
  if (props.kind === "armWrestle") {
    if (meeting.tabletop === undefined)
      throw new AutoMovieMotionHumanRefusal({
        kind: "participant",
        axis: "roles",
        value: props.roles,
        reason: "both seated performers must be included in the tabletop fit",
        fix: "play both roles in the same meeting",
      });
    return {
      meeting,
      frames: meeting.tabletop.frames,
      elbows: meeting.tabletop.elbows,
      time: meeting.instants.stroke - context.offset,
    };
  }
  const heading: IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(
      meeting.frame.yaw,
    );
  // The meeting keeps its contacts and normals in its own frame; each
  // role's frame is in the world.
  const place: (local: IAutoMovieVector3) => IAutoMovieVector3 =
    prepareHumanFramePoint(meeting.frame);
  const arc: (normal: IAutoMovieVector3) => IAutoMovieQuaternion =
    prepareHumanMeetingUpRotation();
  const frames: Record<string, IAutoMovieRigidTransform> = {};
  for (const [name, local] of Object.entries(meeting.contacts)) {
    const normal: IAutoMovieVector3 | undefined = meeting.normals?.[name];
    const world: IAutoMovieVector3 | undefined =
      normal === undefined
        ? undefined
        : AutoMovieEngineQuaternion.rotateVector(heading, normal);
    const turn: number | undefined = meeting.turns?.[name];
    frames[name] = {
      position: place(local),
      rotation:
        world === undefined
          ? heading
          : props.kind === "handshake" && turn !== undefined
            ? prepareHumanMeetingClaspRotation(
                world,
                props.roles.find((role) => role.name === name)!.side,
                turn,
              )
            : AutoMovieEngineQuaternion.multiply(arc(world), heading),
    };
  }
  return {
    meeting,
    frames,
    time: meeting.instants.stroke - context.offset,
    ...(meeting.turns === undefined ? {} : { turns: meeting.turns }),
    ...(entry.amplitude === undefined ? {} : { amplitude: entry.amplitude }),
  };
}
