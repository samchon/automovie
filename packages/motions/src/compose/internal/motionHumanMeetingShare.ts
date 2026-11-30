import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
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
import { HumanFrame } from "../../posture/internal/HumanFrame";
import { motionHumanMeetingKind } from "./motionHumanMeetingKind";

/*
 * `AutoMovieMotionHumanMeeting.share`: the meeting every role reads, with
 * each role's contact frame and the film second the roles meet at.
 *
 * The kind's entry is evaluated into the kind the context resolves
 * (`motionHumanMeetingKind`), and the meeting itself is the context's
 * (`IAutoMovieMotionHumanActionContext.meeting`): one pure function of where
 * the roles stand at the action's start, the same whichever role plans
 * first. Each role's frame stands at its contact's point, faces the
 * meeting's heading and turns its +Y onto the role's outward normal when the
 * meeting states one (the shortest arc, after the heading). A given `at` is
 * the earliest film second of the contact (the meeting window's `from`), and
 * the roles part after the kind's dwell (`hold` when given); the returned
 * `at` is since this action's start. A role the acting performer does not
 * play, or one the context cannot find, is refused as a participant, and so
 * is a meeting its partner planned whose contact falls before this action
 * starts.
 */
export function motionHumanMeetingShare(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanMeeting.IShare,
  entry: IAutoMovieMotionHumanMeeting.IKind,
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
  const kind: IAutoMovieMotionMeetingKind = motionHumanMeetingKind(
    context,
    entry,
    props,
  );
  let meeting: IAutoMovieMotionMeeting;
  try {
    // A given second only starts the meeting (the window's `from`); the
    // kind's timing parts the roles after its dwell, the given hold or the
    // entry's. A window `to` would overwrite that dwell with the second the
    // contact is left (`motionMeeting`).
    meeting = context.meeting(
      kind,
      props.roles[own]!.name,
      partners,
      props.at === undefined ? undefined : { from: props.at },
    );
  } catch (error: unknown) {
    if (error instanceof AutoMovieMotionHumanRefusal) throw error;
    const index: number = props.roles.findIndex(
      (role: IAutoMovieMotionHumanMeeting.IShareRole): boolean =>
        String(error).includes(role.subject),
    );
    throw new AutoMovieMotionHumanRefusal({
      kind: "participant",
      axis: index === -1 ? "roles" : `roles[${index}].subject`,
      value: props.roles,
      reason: error instanceof Error ? error.message : String(error),
      fix: "name a performer of this performance in each of the meeting's roles",
    });
  }
  // A role reads the meeting its partner planned at the partner's own start;
  // a contact that falls before this action starts cannot be met by it.
  if (meeting.instants.stroke < context.start)
    throw new AutoMovieMotionHumanRefusal({
      kind: "participant",
      axis: "roles",
      value: meeting.instants.stroke,
      feasible: {
        kind: "range",
        minimum: context.start,
        maximum: null,
        unit: "s",
      },
      reason: `the ${props.kind}'s contact falls at ${meeting.instants.stroke.toFixed(3)} s, as its partner planned it, ${(context.start - meeting.instants.stroke).toFixed(3)} s before ${context.subject}'s action starts at ${context.start.toFixed(3)} s`,
      fix: "start this action earlier, or have the partner's action wait for it (sync it on this performer's preceding action)",
    });
  const heading: IAutoMovieQuaternion = AutoMovieEngineQuaternion.fromAxisAngle(
    { x: 0, y: 1, z: 0 },
    meeting.frame.yaw,
  );
  // The meeting keeps its contacts and normals in its own frame; each role's
  // frame is in the world.
  const frames: Record<string, IAutoMovieRigidTransform> = {};
  for (const [name, local] of Object.entries(meeting.contacts)) {
    const normal: IAutoMovieVector3 | undefined = meeting.normals?.[name];
    frames[name] = {
      position: HumanFrame.point(meeting.frame, local),
      rotation:
        normal === undefined
          ? heading
          : AutoMovieEngineQuaternion.multiply(
              arc(AutoMovieEngineQuaternion.rotateVector(heading, normal)),
              heading,
            ),
    };
  }
  return { meeting, frames, at: meeting.instants.stroke - context.start };
}

/*
 * The shortest rotation carrying +Y onto a unit normal; a normal pointing
 * straight down turns about +X.
 */
function arc(normal: IAutoMovieVector3): IAutoMovieQuaternion {
  const n: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(normal);
  const axis: IAutoMovieVector3 = AutoMovieEngineVector3.cross(
    { x: 0, y: 1, z: 0 },
    n,
  );
  const sine: number = AutoMovieEngineVector3.length(axis);
  if (sine === 0)
    return n.y > 0
      ? { x: 0, y: 0, z: 0, w: 1 }
      : AutoMovieEngineQuaternion.fromAxisAngle({ x: 1, y: 0, z: 0 }, 180);
  return AutoMovieEngineQuaternion.fromAxisAngle(
    axis,
    (Math.atan2(sine, n.y) * 180) / Math.PI,
  );
}
