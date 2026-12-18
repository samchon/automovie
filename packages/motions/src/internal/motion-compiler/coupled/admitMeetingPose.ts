import { AutoMovieCoreBoneIndex } from "@automovie/core";
import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanMeeting,
  IAutoMovieResolvedBone,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { readHumanPerformerBinding } from "../../human-performance-reading/readHumanPerformerBinding";
import { admitHumanNumericRange } from "../../human-refusal-diagnostics/admitHumanNumericRange";
import { refuseHumanMotion } from "../../human-refusal-diagnostics/refuseHumanMotion";
import type { IMeetingPoseAnchor } from "./IMeetingPoseAnchor";
import type { IMeetingPoseContact } from "./IMeetingPoseContact";
import type { IMeetingPoseJoint } from "./IMeetingPoseJoint";

/**
 * Bind a key pose's roles to their performers and its joints to the roles.
 *
 * @param context The performer and its cast.
 * @param props The declared pose.
 * @param path The operand's address, for the findings.
 * @returns The bodies, the keys and the joints by the roles' order, or the
 *   finding of a role, a performer or a joint that is missing or repeated, or of
 *   an offset or a point that is not finite.
 */
export function admitMeetingPose(
  context: IAutoMovieMotionHumanActionContext,
  props: Pick<
    IAutoMovieMotionHumanMeeting.IMesh,
    "role" | "roles" | "pose" | "contacts" | "anchors"
  >,
  path: string,
): IAutoMovieResult<IAdmitted, IAutoMovieMotionError, null> {
  const names: readonly string[] = props.roles.map(({ name }) => name);
  const bodies: IAutoMovieMotionHumanBody[] = [];
  const keys: IAutoMovieMotionHumanMeeting.IMeshKey[] = [];
  for (const [i, { name, subject }] of props.roles.entries()) {
    if (names.indexOf(name) !== i)
      return refuseHumanMotion(
        {
          performer: context.subject,
          kind: "parameter",
          axis: `${path}.props.roles[${i}].name`,
          value: name,
          reason: "a role occurs more than once",
          fix: "name each role once",
        },
        context.offset,
      );
    if (props.roles.findIndex((each) => each.subject === subject) !== i)
      return refuseHumanMotion(
        {
          performer: context.subject,
          kind: "participant",
          axis: `${path}.props.roles[${i}].subject`,
          value: subject,
          reason: "the performer already takes another role of the pose",
          fix: "assign distinct performers to the roles",
        },
        context.offset,
      );
    const key: IAutoMovieMotionHumanMeeting.IMeshKey | undefined =
      Object.hasOwn(props.pose, name) ? props.pose[name] : undefined;
    if (key === undefined)
      return refuseHumanMotion(
        {
          performer: context.subject,
          kind: "parameter",
          axis: `${path}.props.pose.${name}`,
          value: Object.keys(props.pose),
          feasible: { kind: "alternatives", values: Object.keys(props.pose) },
          reason: `the key pose has no body for the role "${name}"`,
          fix: "give the key pose one body for each role",
        },
        context.offset,
      );
    if (key.bones[AutoMovieCoreBoneIndex.hips] === undefined)
      return refuseHumanMotion(
        {
          performer: context.subject,
          kind: "parameter",
          axis: `${path}.props.pose.${name}.bones`,
          value: listBones(key),
          reason: `the key pose of the role "${name}" places no hips`,
          fix: "resolve the role's whole body at the key pose",
        },
        context.offset,
      );
    keys.push(key);
    // Every role fits the same bodies, so a performer's own narrowed ranges are
    // not read here: its partners cannot see them.
    if (subject === context.subject)
      bodies.push(context.body.source ?? context.body);
    else {
      const bound: ReturnType<typeof readHumanPerformerBinding> =
        readHumanPerformerBinding(context, subject);
      if (!bound.success) return bound;
      bodies.push(bound.value.body.source ?? bound.value.body);
    }
  }
  const role: number = names.indexOf(props.role);
  if (role === -1 || props.roles[role]!.subject !== context.subject)
    return refuseHumanMotion(
      {
        performer: context.subject,
        kind: "participant",
        axis: `${path}.props.role`,
        value: props.role,
        feasible: {
          kind: "alternatives",
          values: props.roles.flatMap(({ name, subject }): string[] =>
            subject === context.subject ? [name] : [],
          ),
        },
        reason: `${context.subject} does not play the role "${props.role}"`,
        fix: "name the role that this performer plays",
      },
      context.offset,
    );

  function joint(
    named: IAutoMovieMotionHumanMeeting.IMeshJoint,
    axis: string,
  ): IAutoMovieResult<IMeetingPoseJoint, IAutoMovieMotionError, null> {
    const index: number = names.indexOf(named.role);
    if (index === -1)
      return refuseHumanMotion(
        {
          performer: context.subject,
          kind: "parameter",
          axis: `${axis}.role`,
          value: named.role,
          feasible: { kind: "alternatives", values: names },
          reason: "the joint names a role outside the pose",
          fix: "name a role of the pose",
        },
        context.offset,
      );
    const bone: number = AutoMovieCoreBoneIndex[named.bone];
    if (
      keys[index]!.bones[bone] === undefined ||
      bodies[index]!.bones[bone] === undefined
    )
      return refuseHumanMotion(
        {
          performer: context.subject,
          kind: "parameter",
          axis: `${axis}.bone`,
          value: named.bone,
          feasible: { kind: "alternatives", values: listBones(keys[index]!) },
          reason: `the role "${named.role}" has no joint ${named.bone}`,
          fix: "name a joint that the key pose and the performer both have",
        },
        context.offset,
      );
    return { success: true, value: { role: index, bone: named.bone } };
  }
  function place(
    point: IAutoMovieVector3,
    axis: string,
  ): IAutoMovieResult<IAutoMovieVector3, IAutoMovieMotionError, null> {
    for (const coordinate of ["x", "y", "z"] as const) {
      const admitted: ReturnType<typeof admitHumanNumericRange> =
        admitHumanNumericRange(`${axis}.${coordinate}`, point[coordinate], {
          kind: "range",
          minimum: -Number.MAX_VALUE,
          maximum: Number.MAX_VALUE,
          unit: "m",
        });
      if (!admitted.success) return admitted;
    }
    return { success: true, value: point };
  }
  const contacts: IMeetingPoseContact[] = [];
  for (const [i, contact] of props.contacts.entries()) {
    const axis: string = `${path}.props.contacts[${i}]`;
    const a: ReturnType<typeof joint> = joint(contact.a, `${axis}.a`);
    if (!a.success) return a;
    const b: ReturnType<typeof joint> = joint(contact.b, `${axis}.b`);
    if (!b.success) return b;
    if (a.value.role === b.value.role)
      return refuseHumanMotion(
        {
          performer: context.subject,
          kind: "parameter",
          axis,
          value: contact.a.role,
          reason: "the contact joins a role to itself",
          fix: "join joints of two different roles",
        },
        context.offset,
      );
    if (contact.offset === undefined) {
      contacts.push({ a: a.value, b: b.value });
      continue;
    }
    const offset: ReturnType<typeof place> = place(
      contact.offset,
      `${axis}.offset`,
    );
    if (!offset.success) return offset;
    contacts.push({ a: a.value, b: b.value, offset: offset.value });
  }
  const anchors: IMeetingPoseAnchor[] = [];
  for (const [i, anchor] of (props.anchors ?? []).entries()) {
    const axis: string = `${path}.props.anchors[${i}]`;
    const named: ReturnType<typeof joint> = joint(anchor, axis);
    if (!named.success) return named;
    if (
      anchors.some(
        (other: IMeetingPoseAnchor): boolean =>
          other.role === named.value.role && other.bone === named.value.bone,
      )
    )
      return refuseHumanMotion(
        {
          performer: context.subject,
          kind: "parameter",
          axis,
          value: anchor.bone,
          reason: "this role's joint already has an anchor",
          fix: "give that joint one fixed point",
        },
        context.offset,
      );
    const point: ReturnType<typeof place> = place(anchor.point, `${axis}.point`);
    if (!point.success) return point;
    anchors.push({ ...named.value, point: point.value });
  }
  return { success: true, value: { role, bodies, keys, contacts, anchors } };
}

/** The bones a key pose resolves. */
function listBones({
  bones,
}: IAutoMovieMotionHumanMeeting.IMeshKey): readonly string[] {
  return bones.flatMap((each: IAutoMovieResolvedBone | undefined): string[] =>
    each === undefined ? [] : [each.bone],
  );
}

/** A key pose bound to its performers, every list in the roles' order. */
interface IAdmitted {
  /** This performer's role. */
  readonly role: number;

  /** The performers' bodies. */
  readonly bodies: readonly IAutoMovieMotionHumanBody[];

  /** The key poses. */
  readonly keys: readonly IAutoMovieMotionHumanMeeting.IMeshKey[];

  /** The joints kept together. */
  readonly contacts: readonly IMeetingPoseContact[];

  /** The joints held at points. */
  readonly anchors: readonly IMeetingPoseAnchor[];
}
