import type {
  AutoMovieHumanLimb,
  AutoMovieHumanoidBone,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFrame,
  IAutoMovieMotionHumanMeeting,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionMeetingRole,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../law/AutoMovieMotionHumanRefusal";
import { HumanFrame } from "../posture/internal/HumanFrame";
import { HumanHoldMesh } from "../posture/internal/HumanHoldMesh";
import { pendingAuthoringMember } from "./internal/pendingAuthoringMember";

/**
 * What the performers of one meeting read in common: the meeting's key pose
 * adapted to their own bodies.
 *
 * Every role's law reads the same record. A meeting's record is a pure function
 * of the bodies and the meeting, never of which role asks first, so no law
 * derives its partner's side of a contact.
 */
export namespace AutoMovieMotionHumanMeeting {
  /**
   * One shared contact for the roles of a meeting (a hand-over, a handshake, a
   * high five), computed from every role's reach and given to every role
   * (motion laws, contacts.md "Contact between performers"), with its second
   * given (`at`) or computed.
   *
   * Refuses with `participant` (axis `roles[i].subject`) for an absent role,
   * and with `reach` (axis `roles`) when no point lies within every role's
   * reach, `feasible` the distance between the performers that would allow
   * one.
   *
   * @param context The occurrence's context.
   * @param props The kind, the roles, the prop and the second.
   * @returns The shared meeting.
   */
  export function share(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanMeeting.IShare,
  ): IAutoMovieMotionHumanMeeting.IShared {
    return pendingAuthoringMember("AutoMovieMotionHumanMeeting.share", "A4", [context, props]);
  }

  /**
   * The second a partner's named event happens, plus the reaction delay
   * (`partner.reaction` when absent), since the action's start.
   *
   * Refuses with `participant` (axis `partner`) when the partner has no such
   * event.
   *
   * @param context The occurrence's context.
   * @param props The partner, the event and the delay.
   * @returns Seconds since the action's start.
   */
  export function wait(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanMeeting.IWait,
  ): number {
    return pendingAuthoringMember("AutoMovieMotionHumanMeeting.wait", "A4", [context, props]);
  }

  /**
   * A two-person key pose adapted to both performers' bodies by Laplacian
   * deformation of the interaction mesh (Ho, Komura and Tai 2010): a
   * tetrahedral mesh over every joint of both bodies at the key pose records
   * how they lie among each other, and the adapted pose deforms it least while
   * each body takes its own bone lengths and each contact keeps the offset its
   * two joints have at the key pose. The solve has fixed budgets and starts
   * from the key pose, so the record is the same on every call.
   *
   * The key pose is placed in the meeting's frame and the result is in world
   * metres where the meeting stands. A performer whose body is the reference
   * body keeps the key pose exactly. A law hands each role's limb goals and hip
   * shift to the commands that place its body.
   *
   * @param context The occurrence's context, which reads each role's body.
   * @param props The meeting, the two roles, the key pose and its contacts.
   * @returns Each role's adapted pose.
   * @throws {AutoMovieMotionHumanRefusal} `parameter`, when both roles are one
   *   (axis `roles`), a role has no key pose (axis `pose.<role>`), or a contact
   *   names a joint its role's key pose lacks (axis `contacts[i].a` or
   *   `contacts[i].b`); `participant`, when the meeting lacks a role (axis
   *   `roles[i]`).
   */
  export function mesh(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanMeeting.IMesh,
  ): IAutoMovieMotionHumanMeeting.IMeshed {
    const [first, second]: readonly [string, string] = props.roles;
    if (first === second)
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "roles",
        value: props.roles,
        reason: `both roles are "${first}"`,
        fix: "name the meeting's two different roles",
      });
    const keys: [
      IAutoMovieMotionHumanMeeting.IMeshKey,
      IAutoMovieMotionHumanMeeting.IMeshKey,
    ] = [key(props, first), key(props, second)];
    const bodies: [IAutoMovieMotionHumanBody, IAutoMovieMotionHumanBody] = [
      body(context, props, 0),
      body(context, props, 1),
    ];
    props.contacts.forEach(
      (contact: IAutoMovieMotionHumanMeeting.IMeshContact, i: number): void => {
        joint(keys[0], contact.a, `contacts[${i}].a`, first);
        joint(keys[1], contact.b, `contacts[${i}].b`, second);
      },
    );
    const adapted: [
      IAutoMovieMotionHumanMeeting.IMeshRole,
      IAutoMovieMotionHumanMeeting.IMeshRole,
    ] = HumanHoldMesh.adapt(keys, bodies, props.contacts);
    const frame: IAutoMovieMotionHumanFrame = props.meeting.frame;
    return {
      roles: {
        [first]: placed(frame, adapted[0]),
        [second]: placed(frame, adapted[1]),
      },
    };
  }
}

/*
 * A role's key pose, refused when the pose has none.
 */
function key(
  props: IAutoMovieMotionHumanMeeting.IMesh,
  role: string,
): IAutoMovieMotionHumanMeeting.IMeshKey {
  const found: IAutoMovieMotionHumanMeeting.IMeshKey | undefined =
    props.pose[role];
  if (found === undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: `pose.${role}`,
      value: Object.keys(props.pose),
      feasible: { kind: "alternatives", values: Object.keys(props.pose) },
      reason: `the key pose has no body for the role "${role}"`,
      fix: "give the key pose one body for each of the two roles",
    });
  return found;
}

/*
 * The body of the performer in a role's place, refused when the meeting lacks
 * the role.
 */
function body(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanMeeting.IMesh,
  i: 0 | 1,
): IAutoMovieMotionHumanBody {
  const role: string = props.roles[i];
  const present:
    | Pick<IAutoMovieMotionMeetingRole, "name" | "subject">
    | undefined = props.meeting.roles.find(
    (r: Pick<IAutoMovieMotionMeetingRole, "name" | "subject">): boolean =>
      r.name === role,
  );
  if (present === undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "participant",
      axis: `roles[${i}]`,
      value: role,
      feasible: {
        kind: "alternatives",
        values: props.meeting.roles.map(
          (r: Pick<IAutoMovieMotionMeetingRole, "name" | "subject">): string =>
            r.name,
        ),
      },
      reason: `the meeting "${props.meeting.kind}" has no performer in the role "${role}"`,
      fix: "place a performer in every role the key pose adapts",
    });
  return present.subject === context.subject
    ? context.body
    : context.performer(present.subject).body;
}

/*
 * Refuse a contact on a joint its role's key pose lacks.
 */
function joint(
  key: IAutoMovieMotionHumanMeeting.IMeshKey,
  bone: AutoMovieHumanoidBone,
  axis: string,
  role: string,
): void {
  if (!key.bones.has(bone))
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis,
      value: bone,
      feasible: { kind: "alternatives", values: [...key.bones.keys()] },
      reason: `the key pose of the role "${role}" has no joint ${bone}`,
      fix: "name a joint the role's key pose resolves",
    });
}

/*
 * A role's adapted pose, from the meeting's frame into world metres: points
 * through the frame, the shift turned by its heading alone.
 */
function placed(
  frame: IAutoMovieMotionHumanFrame,
  local: IAutoMovieMotionHumanMeeting.IMeshRole,
): IAutoMovieMotionHumanMeeting.IMeshRole {
  const turned: IAutoMovieMotionHumanFrame = {
    origin: { x: 0, y: 0, z: 0 },
    yaw: frame.yaw,
  };
  const joints: Map<AutoMovieHumanoidBone, IAutoMovieVector3> = new Map();
  for (const [bone, point] of local.joints)
    joints.set(bone, HumanFrame.point(frame, point));
  const limbs: IAutoMovieMotionHumanPosture.LimbGoals = {};
  for (const [limb, goal] of Object.entries(local.limbs) as [
    AutoMovieHumanLimb,
    IAutoMovieHumanLimbGoal,
  ][])
    limbs[limb] = {
      point: HumanFrame.point(frame, goal.point),
      bend: HumanFrame.point(frame, goal.bend),
    };
  return {
    joints,
    shift: HumanFrame.point(turned, local.shift),
    limbs,
  };
}
