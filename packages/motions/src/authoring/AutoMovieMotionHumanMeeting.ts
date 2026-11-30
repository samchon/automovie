import type {
  AutoMovieHumanLimb,
  AutoMovieHumanoidBone,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFrame,
  IAutoMovieMotionHumanMeeting,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionMeetingRole,
  IAutoMovieVector3,
} from "@automovie/interface";

import {
  motionHumanMeetingCue,
  motionHumanMeetingShare,
  motionHumanMeetingWait,
} from "../compose/internal/motionHumanMeetingShare";
import { AutoMovieMotionHumanRefusal } from "../law/AutoMovieMotionHumanRefusal";
import { HumanFrame } from "../posture/internal/HumanFrame";
import { HumanHoldMesh } from "../posture/internal/HumanHoldMesh";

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
   * Give every performer of a contact made together (a hand-over, a handshake,
   * a high five) the same meeting: where each contact is, which way it faces,
   * and when the performers meet.
   *
   * Use it in each role's law of a two- or more-person contact, so no law
   * guesses its partner's side. To adapt a whole two-person key pose to both
   * bodies (an embrace, a lift), use `mesh` on the meeting this returns.
   *
   * Inputs: `kind`, the kind of contact (its roles and default places);
   * `roles`, each role's name, performer and contacting hand, one of them
   * played by this performer; `prop`, the prop the contact passes or touches
   * (absent: none); `at`, the film second the contact falls at (absent: the
   * meeting's natural second from where the roles stand).
   *
   * Result: a value, not a part. `meeting` is the shared record; `frames` gives
   * each contact's world frame, at the contact's point, facing the meeting's
   * heading, its `+Y` turned onto the contact's outward normal where the
   * meeting states one; `at` is the contact's second since this action's start.
   * Every role reads the same record, whichever plans first.
   *
   * Refusals:
   *
   * - `participant` (axis `roles`): this performer plays no role; give it one of
   *   the meeting's roles;
   * - `participant` (axis `roles[i].subject`): a role's performer is not in the
   *   performance; name one that is;
   * - `reach`: no point lies within every role's reach; stand the performers
   *   closer, by the distance the refusal gives.
   *
   * Variation: none; the meeting is a pure function of where the roles stand.
   *
   * Source: the shared-contact rule of the motion laws (contacts between
   * performers), computed once for all roles.
   *
   * @param context The occurrence's context.
   * @param props The meeting's kind, its roles, the prop and the given second.
   * @returns The meeting, each contact's world frame and the contact's second.
   * @throws {AutoMovieMotionHumanRefusal} `participant` or `reach`, as above.
   */
  export function share(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanMeeting.IShare,
  ): IAutoMovieMotionHumanMeeting.IShared {
    return motionHumanMeetingShare(context, props);
  }

  /**
   * When to wait until for another performer's or an entity's event: a receiver
   * opening its hand as the giver lets go, a rider rising as the horse's
   * diagonal lands.
   *
   * Use it to time this action's instant to a partner instead of a fixed delay.
   * To make the contact itself, use `share`.
   *
   * Inputs: `partner`, another action's anchor, or an entity (a horse, a door,
   * a vehicle) whose plan names the event; `event`, the event's name on the
   * partner action, or the instant's name on the entity's plan; `delay`, the
   * reaction delay in seconds added after it (absent: the performer's draw of
   * the generic reaction range, `AutoMovieMotionHumanVariation.reaction`).
   *
   * Result: a number, seconds since this action's start (negative when the
   * event falls before it). It is not a part.
   *
   * Refusals: `participant` (axis `partner`) when the partner's action has no
   * such event (its events are given as the alternatives) or the entity's plan
   * names no such instant; wait on one it has. It throws an `Error` when the
   * partner is neither an earlier action nor an entity of the performance.
   *
   * Variation: the absent delay is the performer's seeded reaction draw
   * (`AutoMovieMotionHumanVariation.reaction`).
   *
   * Source: event-timed coordination of the motion laws; the reaction delay is
   * the defaults table's.
   *
   * @param context The occurrence's context.
   * @param props The partner, its event and the delay.
   * @returns Seconds since this action's start.
   * @throws {AutoMovieMotionHumanRefusal} `participant`, as above.
   * @throws {Error} When the partner is neither an action placed earlier nor an
   *   entity of the performance.
   */
  export function wait(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanMeeting.IWait,
  ): number {
    return motionHumanMeetingWait(context, props);
  }

  /**
   * Give an animal, a vehicle or another entity a cue at an instant of the act:
   * a rider's leg aid that asks the horse to canter, a whip stroke, a call to a
   * dog.
   *
   * Use it for a signal another entity's own movement answers. The cue moves no
   * part of this body; pair it with the gesture that gives it (a heel pressed
   * in, an arm swung) from the owner that moves that limb.
   *
   * Inputs: `phases`, the act's phases; `entity`, the cued entity's id; `name`,
   * the cue in that entity's vocabulary (`legAid`, `whip`, `halt`); `at`, the
   * instant it is given.
   *
   * Result: a part that writes no channel and reports no event or default; it
   * carries one cue (`IAutoMovieMotionHumanAuthoring.IPart.cues`). The
   * performance publishes it on the entity's cue track before the entity's law
   * plans, and that law admits it or refuses a change no cue asked for.
   *
   * Refusals: none here; the entity's law refuses an unaided change.
   *
   * Variation: none.
   *
   * Source: riding aids as cue tracks (a transition admitted only when an aid
   * cues it).
   *
   * @param _context The occurrence's context, which a cue does not read.
   * @param props The phases, the entity, the cue's name and its instant.
   * @returns The part with the cue.
   */
  export function cue(
    _context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanMeeting.ICue,
  ): IAutoMovieMotionHumanAuthoring.IPart {
    return motionHumanMeetingCue(props);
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
