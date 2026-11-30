import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanMeeting,
  IAutoMovieMotionHumanPlacedAction,
  IAutoMovieMotionMeeting,
  IAutoMovieMotionMeetingKind,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanVariation } from "../../authoring/AutoMovieMotionHumanVariation";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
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
 * meeting states one (the shortest arc,
 * after the heading). A given t pins the contact's film second (the
 * meeting's window); the returned t is since this action's start. A role
 * the acting performer does not play, or one the context cannot find, is
 * refused as a participant.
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
    meeting = context.meeting(
      kind,
      props.roles[own]!.name,
      partners,
      props.at === undefined ? undefined : { from: props.at, to: props.at },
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
  const heading: IAutoMovieQuaternion = AutoMovieEngineQuaternion.fromAxisAngle(
    { x: 0, y: 1, z: 0 },
    meeting.frame.yaw,
  );
  const frames: Record<string, IAutoMovieRigidTransform> = {};
  for (const [name, point] of Object.entries(meeting.contacts)) {
    const normal: IAutoMovieVector3 | undefined = meeting.normals?.[name];
    frames[name] = {
      position: point,
      rotation:
        normal === undefined
          ? heading
          : AutoMovieEngineQuaternion.multiply(arc(normal), heading),
    };
  }
  return { meeting, frames, at: meeting.instants.stroke - context.start };
}

/*
 * `AutoMovieMotionHumanMeeting.wait`: when this action must wait until for a
 * partner's event, in seconds since this action's start: the event's film
 * second, its share of the partner's plan from the partner's start, plus the
 * reaction delay (the performer's draw of the generic reaction range,
 * `AutoMovieMotionHumanVariation.reaction`, when absent, keyed by the
 * partner's event, so waits on two events draw apart).
 */
export function motionHumanMeetingWait(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanMeeting.IWait,
): number {
  const delay: number =
    props.delay ??
    AutoMovieMotionHumanVariation.reaction(context, {
      stimulus: `${props.partner}.${props.event}`,
    }).seconds;
  let partner: IAutoMovieMotionHumanPlacedAction | undefined;
  try {
    partner = context.action(props.partner);
  } catch (error: unknown) {
    // Not an action's anchor: an entity's plan may name the event instead.
    if (context.entity === undefined) throw error;
  }
  if (partner === undefined) {
    const at: number | undefined = context.entity!(props.partner).instant(
      props.event,
    );
    if (at === undefined)
      throw new AutoMovieMotionHumanRefusal({
        kind: "participant",
        axis: "partner",
        value: props.event,
        reason: `the entity ${props.partner}'s plan names no instant "${props.event}"`,
        fix: "wait on one of the entity plan's instants",
      });
    return at + delay - context.start;
  }
  const event: IAutoMovieMotionEvent | undefined = partner.plan.events.find(
    (candidate: IAutoMovieMotionEvent): boolean =>
      candidate.name === props.event,
  );
  if (event === undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "participant",
      axis: "partner",
      value: props.event,
      feasible: {
        kind: "alternatives",
        values: partner.plan.events.map(
          (candidate: IAutoMovieMotionEvent): string => candidate.name,
        ),
      },
      reason: `the partner's ${partner.name} has no event "${props.event}"`,
      fix: "wait on one of the partner action's events",
    });
  return (
    partner.start + event.share * partner.plan.duration + delay - context.start
  );
}

/*
 * `AutoMovieMotionHumanMeeting.cue`: a part that gives an entity one cue at
 * an instant of the act, which the performance publishes on the entity's cue
 * track before the entity's law plans.
 */
export function motionHumanMeetingCue(
  props: IAutoMovieMotionHumanMeeting.ICue,
): IAutoMovieMotionHumanAuthoring.IPart {
  return {
    primitives: [],
    modifiers: [],
    events: [],
    claims: [],
    defaults: [],
    leans: [],
    attachments: [],
    cues: [
      {
        entity: props.entity,
        name: props.name,
        seconds: props.phases.at(props.at),
      },
    ],
  };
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
