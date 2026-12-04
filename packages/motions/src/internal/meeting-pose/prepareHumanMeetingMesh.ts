import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanMeeting,
} from "@automovie/interface";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { requireHumanMeetingMeshKey } from "./requireHumanMeetingMeshKey";
import { requireHumanMeetingMeshSubject } from "./requireHumanMeetingMeshSubject";
import { HumanHoldMesh } from "../../posture/internal/HumanHoldMesh";
import { requireHumanMeetingMeshJoint } from "./requireHumanMeetingMeshJoint";
import { requireHumanMeetingMeshBone } from "./requireHumanMeetingMeshBone";
import { prepareHumanMeetingMeshAnchors } from "./prepareHumanMeetingMeshAnchors";
import { preparePlaceHumanMeetingMeshRole } from "./preparePlaceHumanMeetingMeshRole";

/** Adapt the bodies to the meeting's contacts and place every role. */
export function prepareHumanMeetingMesh(
  context: IAutoMovieMotionHumanActionContext,
  props:
    | IAutoMovieMotionHumanMeeting.IMesh
    | IAutoMovieMotionHumanMeeting.IGroupMesh,
): IAutoMovieMotionHumanMeeting.IMeshed {
  const roles: readonly string[] = props.roles;
  const index: ReadonlyMap<string, number> = new Map(
    roles.map((role: string, i: number): [string, number] => [role, i]),
  );
  if (index.size !== roles.length)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "roles",
      value: roles,
      reason: "a role occurs more than once",
      fix: "name each role once",
    });
  const keys: readonly IAutoMovieMotionHumanMeeting.IMeshKey[] = roles.map(
    (role: string): IAutoMovieMotionHumanMeeting.IMeshKey => requireHumanMeetingMeshKey(props, role),
  );
  const seen: Set<string> = new Set();
  const bodies: readonly IAutoMovieMotionHumanBody[] = roles.map(
    (role: string, i: number): IAutoMovieMotionHumanBody => {
      const subject: string = requireHumanMeetingMeshSubject(props.meeting, role, i);
      if ("type" in props) {
        if (seen.has(subject))
          throw new AutoMovieMotionHumanRefusal({
            kind: "participant",
            axis: `roles[${i}]`,
            value: subject,
            reason: "the performer already takes another role in the group",
            fix: "assign distinct performers to the group's roles",
          });
        seen.add(subject);
      }
      return subject === context.subject
        ? context.body
        : context.performer(subject).body;
    },
  );
  const contacts: readonly HumanHoldMesh.IContact[] =
    "type" in props
      ? props.contacts.map(
          (
            edge: IAutoMovieMotionHumanMeeting.IGroupMeshContact,
            i: number,
          ): HumanHoldMesh.IContact => {
            const path: string = `contacts[${i}]`;
            const a: HumanHoldMesh.IJoint = requireHumanMeetingMeshJoint(
              edge.a,
              `${path}.a`,
              index,
              keys,
            );
            const b: HumanHoldMesh.IJoint = requireHumanMeetingMeshJoint(
              edge.b,
              `${path}.b`,
              index,
              keys,
            );
            if (a.role === b.role)
              throw new AutoMovieMotionHumanRefusal({
                kind: "parameter",
                axis: path,
                value: edge.a.role,
                reason: "the contact joins a role to itself",
                fix: "join joints from two different roles",
              });
            return {
              a,
              b,
              ...(edge.offset === undefined ? {} : { offset: edge.offset }),
            };
          },
        )
      : props.contacts.map(
          (
            edge: IAutoMovieMotionHumanMeeting.IMeshContact,
            i: number,
          ): HumanHoldMesh.IContact => {
            requireHumanMeetingMeshBone(keys[0]!, edge.a, `contacts[${i}].a`, props.roles[0]);
            requireHumanMeetingMeshBone(keys[1]!, edge.b, `contacts[${i}].b`, props.roles[1]);
            return {
              a: { role: 0, bone: edge.a },
              b: { role: 1, bone: edge.b },
            };
          },
        );
  const anchors: readonly HumanHoldMesh.IAnchor[] | undefined =
    "type" in props && props.anchors !== undefined
      ? prepareHumanMeetingMeshAnchors(props.anchors, index, keys)
      : undefined;
  const adapted: readonly IAutoMovieMotionHumanMeeting.IMeshRole[] =
    HumanHoldMesh.prepareAdapt(bodies, contacts, anchors)(keys);
  const placed: (
    local: IAutoMovieMotionHumanMeeting.IMeshRole,
  ) => IAutoMovieMotionHumanMeeting.IMeshRole = preparePlaceHumanMeetingMeshRole(
    props.meeting.frame,
  );
  return {
    roles: Object.fromEntries(
      roles.map(
        (
          role: string,
          i: number,
        ): [string, IAutoMovieMotionHumanMeeting.IMeshRole] => [
          role,
          placed(adapted[i]!),
        ],
      ),
    ),
  };
}
