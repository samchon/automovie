import {
  AutoMovieCoreMath,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionError,
  IAutoMovieMotionFrameTargetMeeting,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanArmWrestle,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanMeeting,
  IAutoMovieMotionHumanSideRule,
  IAutoMovieMotionMeeting,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { refuseHumanMotion } from "../../human-refusal-diagnostics/refuseHumanMotion";
import { toHumanMotionError } from "../../human-refusal-diagnostics/toHumanMotionError";
import { HUMAN_MEETING_KINDS } from "../../meeting-contacts/HUMAN_MEETING_KINDS";
import { withContactWarnings } from "../../partner-contact/withContactWarnings";
import { prepareHumanFramePoint } from "../../reference-frames/prepareHumanFramePoint";
import { prepareReferenceFrameAt } from "../../reference-frames/prepareReferenceFrameAt";
import { readHumanSide } from "../composition/readHumanSide";
import { createMeetingDemand } from "./createMeetingDemand";

/**
 * Find where one role makes a contact that two performers share.
 *
 * Both roles read one place, whichever is prepared first, from the bodies as
 * they stand when they set out.
 *
 * @param context The performer that asks, one of the roles.
 * @param target The contact and the role.
 * @param path The target's address, for the findings.
 * @returns The contact's world frame, its +Y out of the role's contacting
 *   surface and its +Z along a hand's fingers. A thing held between the two
 *   stands upright, with its +Z at the partner. An elbow's is its pad's face
 *   frame at the declared point.
 */
export function readMeetingFrame(
  context: IAutoMovieMotionHumanActionContext,
  target: IAutoMovieMotionFrameTargetMeeting,
  path: string,
): IAutoMovieResult<IAutoMovieRigidTransform, IAutoMovieMotionError, null> {
  const { meeting, role }: IAutoMovieMotionFrameTargetMeeting = target;
  const axis: string = `${path}.meeting.roles`;
  const kind: IAutoMovieMotionHumanMeeting.IKind =
    HUMAN_MEETING_KINDS[meeting.kind];
  const refusal: ReturnType<typeof refuseHumanMotion> | undefined = refuseCast(
    context,
    target,
    kind,
    path,
  );
  if (refusal !== undefined) return refusal;
  // An elbow bears on its role's still pad: the pad's own face frame at its
  // declared point, as the tabletop contact seated it at aae68a6b2c. Two roles
  // on one face find their places from the clasp, after the meeting below.
  let shared: IAutoMovieMotionHumanArmWrestle.IParamsPad | undefined;
  if (target.contact === "elbow") {
    if (meeting.kind !== "armWrestle")
      return refuseHumanMotion(
        {
          performer: context.subject,
          kind: "parameter",
          axis: `${path}.contact`,
          value: target.contact,
          feasible: { kind: "alternatives", values: ["partner"] },
          reason: `a ${meeting.kind} states no elbows`,
          fix: "name the partner contact",
        },
        context.offset,
      );
    const pad: IAutoMovieMotionHumanArmWrestle.IParamsPad =
      meeting.elbows[role as keyof typeof meeting.elbows];
    const { first, second } = meeting.elbows;
    if (first.prop !== second.prop || first.point !== second.point)
      return prepareReferenceFrameAt(context, {
        target: { type: "site", entity: pad.prop, site: pad.point },
      })(0);
    shared = pad;
  }

  const sides: Record<string, AutoMovieHumanSide> = {};
  for (const [i, { name, subject, side }] of meeting.roles.entries()) {
    const read: ReturnType<typeof readRoleSide> = readRoleSide(
      context,
      subject,
      side,
      `${axis}[${i}].side`,
    );
    if (!read.success) return read;
    sides[name] = read.value;
  }
  let point: IAutoMovieVector3 | undefined;
  if (meeting.kind !== "armWrestle" && meeting.at !== undefined) {
    const at: ReturnType<ReturnType<typeof prepareReferenceFrameAt>> =
      prepareReferenceFrameAt(context, { target: meeting.at })(0);
    if (!at.success) return at;
    point = at.value.position;
  }
  const own: IAutoMovieMotionHumanMeeting.IShareRole = meeting.roles.find(
    ({ subject }): boolean => subject === context.subject,
  )!;
  const met: IAutoMovieMotionMeeting.IResult = context.meeting(
    createMeetingDemand(
      context,
      nameMeeting(meeting, sides, point),
      kind,
      sides,
      point,
      axis,
    ),
    own.name,
    meeting.roles.flatMap(
      ({ name, subject }): IAutoMovieMotionHumanActionContext.IPartner[] =>
        name === own.name ? [] : [{ role: name, subject }],
    ),
  );
  if (!met.success)
    return {
      ...met,
      value: null,
      errors: met.errors.map(
        (finding: IAutoMovieMotionError): IAutoMovieMotionError =>
          locateMissing(context, finding, meeting.roles, axis),
      ),
    };
  const { frame, contacts, normals }: IAutoMovieMotionMeeting = met.value;
  const toward: IAutoMovieVector3 = AutoMovieCoreQuaternion.rotateVector(
    AutoMovieCoreQuaternion.prepareAxisAngle(UP)(frame.yaw),
    normals![role]!,
  );
  if (shared !== undefined && meeting.kind === "armWrestle")
    return withContactWarnings(
      placeSharedElbow(context, meeting, role, shared, toward),
      met,
    );
  return withContactWarnings(
    {
      success: true,
      value: {
        position: prepareHumanFramePoint(frame)(contacts[role]!),
        rotation: turnContact(
          kind.roles.find(({ name }): boolean => name === role)!.contact,
          sides[role]!,
          toward,
        ),
      },
    },
    met,
  );
}

/**
 * Plant an elbow on the face both roles share.
 *
 * The clasp stands over `over` with the fingers up, so each forearm rises
 * upright from its elbow to its palm, and the two palms meet in the plane
 * across the line between the roles. A forearm's axis lies its own radius
 * behind that plane, on its own role's side, so the elbow bears on the face
 * where the upright axis meets it: beneath `over`, a forearm's radius toward
 * the role.
 *
 * @param toward The level direction from this role to its partner.
 */
function placeSharedElbow(
  context: IAutoMovieMotionHumanActionContext,
  meeting: IAutoMovieMotionHumanMeeting.IShareArmWrestle,
  role: string,
  pad: IAutoMovieMotionHumanArmWrestle.IParamsPad,
  toward: IAutoMovieVector3,
): IAutoMovieResult<IAutoMovieRigidTransform, IAutoMovieMotionError, null> {
  const face: ReturnType<ReturnType<typeof prepareReferenceFrameAt>> =
    prepareReferenceFrameAt(context, {
      target: { type: "site", entity: pad.prop, site: pad.point },
    })(0);
  if (!face.success) return face;
  const subject: string = meeting.roles.find(({ name }): boolean => name === role)!.subject;
  const { forearmRadius }: IAutoMovieMotionHumanBody["measure"] = (
    subject === context.subject ? context.body : context.performer(subject).body
  ).measure;
  const normal: IAutoMovieVector3 = AutoMovieCoreQuaternion.rotateVector(face.value.rotation, UP);
  const beneath: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
    meeting.over,
    AutoMovieCoreVector3.scale(
      normal,
      AutoMovieCoreVector3.dot(AutoMovieCoreVector3.subtract(meeting.over, face.value.position), normal),
    ),
  );
  const back: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
    AutoMovieCoreVector3.scale(toward, -1),
    AutoMovieCoreVector3.scale(normal, -AutoMovieCoreVector3.dot(toward, normal)),
  );
  return {
    ...face,
    value: {
      position: AutoMovieCoreVector3.add(
        beneath,
        AutoMovieCoreVector3.scale(AutoMovieCoreVector3.normalize(back), forearmRadius),
      ),
      rotation: face.value.rotation,
    },
  };
}

/** Refuse a cast that the kind or the performer does not fit. */
function refuseCast(
  context: IAutoMovieMotionHumanActionContext,
  { meeting, role }: IAutoMovieMotionFrameTargetMeeting,
  kind: IAutoMovieMotionHumanMeeting.IKind,
  path: string,
): ReturnType<typeof refuseHumanMotion> | undefined {
  const names: readonly string[] = kind.roles.map(({ name }): string => name);
  const { roles }: IAutoMovieMotionHumanMeeting.IShareRoles = meeting;
  const axis: string = `${path}.meeting.roles`;
  for (const [i, { name, subject }] of roles.entries()) {
    const known: boolean = names.includes(name);
    if (!known || roles.findIndex((each): boolean => each.name === name) !== i)
      return refuseHumanMotion(
        {
          performer: context.subject,
          kind: "parameter",
          axis: `${axis}[${i}].name`,
          value: name,
          feasible: { kind: "alternatives", values: names },
          reason: known
            ? `the role "${name}" occurs more than once`
            : `a ${meeting.kind} has no role "${name}"`,
          fix: "name each of the kind's roles once",
        },
        context.offset,
      );
    if (roles.findIndex((each): boolean => each.subject === subject) !== i)
      return refuseHumanMotion(
        {
          performer: context.subject,
          kind: "participant",
          axis: `${axis}[${i}].subject`,
          value: subject,
          reason: `${subject} already plays a role of the contact`,
          fix: "name a different performer for each role",
        },
        context.offset,
      );
  }
  if (
    roles.length !== names.length ||
    roles.every(({ subject }): boolean => subject !== context.subject)
  )
    return refuseHumanMotion(
      {
        performer: context.subject,
        kind: "participant",
        axis,
        value: roles,
        feasible: { kind: "alternatives", values: names },
        reason: `the contact needs all of its roles, one of them played by ${context.subject}`,
        fix: "give every role a performer, the acting one among them",
      },
      context.offset,
    );
  if (!names.includes(role))
    return refuseHumanMotion(
      {
        performer: context.subject,
        kind: "parameter",
        axis: `${path}.role`,
        value: role,
        feasible: { kind: "alternatives", values: names },
        reason: `a ${meeting.kind} has no role "${role}"`,
        fix: "name one of the kind's roles",
      },
      context.offset,
    );
  if (
    meeting.kind !== "armWrestle" &&
    meeting.at !== undefined &&
    kind.roles.some(({ contact }): boolean => contact.type !== "hand")
  )
    return refuseHumanMotion(
      {
        performer: context.subject,
        kind: "parameter",
        axis: `${path}.meeting.at`,
        value: meeting.at,
        reason: "a stated point needs a hand of both roles",
        fix: "omit the point, so that the body's own site decides it",
      },
      context.offset,
    );
  return undefined;
}

/** A role's hand. The dominant one is the role's own unless it names another's. */
function readRoleSide(
  context: IAutoMovieMotionHumanActionContext,
  subject: string,
  side: AutoMovieHumanSide | IAutoMovieMotionHumanSideRule,
  path: string,
): IAutoMovieResult<AutoMovieHumanSide, IAutoMovieMotionError, null> {
  if (typeof side === "string") return { success: true, value: side };
  return readHumanSide(
    context,
    side.type === "dominant" && side.of === undefined
      ? { ...side, of: subject }
      : side,
    path,
  );
}

/** What tells a meeting from another of the same cast, in any role order. */
function nameMeeting(
  { kind, roles }: IAutoMovieMotionHumanMeeting.IShare,
  sides: Readonly<Record<string, AutoMovieHumanSide>>,
  point: IAutoMovieVector3 | undefined,
): string {
  return JSON.stringify([
    kind,
    roles
      .map(({ name }): string => `${name}=${sides[name]!}`)
      .sort((a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0)),
    point === undefined ? null : [point.x, point.y, point.z],
  ]);
}

/** Put a missing performer on the role that names it. */
function locateMissing(
  context: IAutoMovieMotionHumanActionContext,
  finding: IAutoMovieMotionError,
  roles: readonly IAutoMovieMotionHumanMeeting.IShareRole[],
  axis: string,
): IAutoMovieMotionError {
  const index: number =
    finding.kind === "participant" && finding.axis === "performer"
      ? roles.findIndex(({ subject }): boolean => subject === finding.value)
      : -1;
  return index === -1
    ? finding
    : toHumanMotionError(
        {
          ...finding,
          axis: `${axis}[${index}].subject`,
          reason: `the role "${roles[index]!.name}" names ${roles[index]!.subject}, and ${finding.reason}`,
          fix: "name a performer of the film in each role",
        },
        finding.location?.filmTime ?? context.offset,
        finding.location?.point,
        finding.severity,
      );
}

/** Turn a contact the way its kind faces it, the partner lying `toward`. */
function turnContact(
  contact: IAutoMovieMotionHumanMeeting.IKindContact,
  side: AutoMovieHumanSide,
  toward: IAutoMovieVector3,
): IAutoMovieRigidTransform["rotation"] {
  if (contact.type === "site") return face(toward, UP);
  switch (contact.facing) {
    case "up":
      return face(UP, toward);
    case "down":
      return face({ x: 0, y: -1, z: 0 }, toward);
    case "medial": {
      // A body that faces +Z has its left at +X.
      const left: IAutoMovieVector3 = { x: toward.z, y: 0, z: -toward.x };
      return face(
        side === "right" ? left : AutoMovieCoreVector3.scale(left, -1),
        toward,
      );
    }
    case "partner":
      return contact.surface === "grip"
        ? face(UP, toward)
        : face(toward, UP);
  }
}

/** The rotation whose +Y and +Z are the two perpendicular directions. */
function face(
  normal: IAutoMovieVector3,
  forward: IAutoMovieVector3,
): IAutoMovieRigidTransform["rotation"] {
  return AutoMovieCoreMath.quaternionFromBasis(
    AutoMovieCoreVector3.cross(normal, forward),
    normal,
    forward,
  );
}

const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
