import { AutoMovieCoreBoneIndex, AutoMovieCoreVector3 } from "@automovie/core";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanJacobian,
  IAutoMovieMotionHumanMeeting,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HUMAN_FIT_ANGLES } from "../../body-fit/HUMAN_FIT_ANGLES";
import { HUMAN_FIT_VARIABLES_BODY } from "../../body-fit/variables/HUMAN_FIT_VARIABLES_BODY";
import type { IMotionViolation } from "../terms/IMotionViolation";
import type { IMotionGroupSolution } from "./IMotionGroupSolution";
import type { IMotionGroupTerm } from "./IMotionGroupTerm";
import { createHumanGroupMember } from "./createHumanGroupMember";
import {
  type IInteractionMeshPoint,
  createInteractionMeshRows,
} from "./createInteractionMeshRows";
import { readHumanKeyPosture } from "./readHumanKeyPosture";
import { solveMotionGroup } from "./solveMotionGroup";

/**
 * Fit one key pose of several performers to their bodies, in the pose's frame.
 *
 * The variables are every performer's root and joints at once. The joints of
 * all bodies keep their interaction mesh by squares of weight 10, and each
 * variable keeps the key pose's value by squares of weight 0.2, as
 * `InteractionMeshRetargeter.solve_single_iteration` weighs them
 * (`laplacian_weights`, `smooth_weight`; amazon-far/holosoma 7dc2568,
 * `holosoma_retargeting/src/interaction_mesh_retargeter.py`). Contacts and
 * anchors are equalities, and joints stay within their ranges.
 *
 * Every role of the pose asks for the same solution, so it is kept by the
 * bodies and the declaration.
 *
 * @param bodies The performers' bodies, in the roles' order.
 * @param keys Each role's key pose, in the same order.
 * @param contacts The joints kept together.
 * @param anchors The joints held at points.
 * @returns Each role's posture, and the contacts, anchors and ranges left
 *   unmet, named from the declaration.
 */
export function solveMeetingPose(
  bodies: readonly IAutoMovieMotionHumanBody[],
  keys: readonly IAutoMovieMotionHumanMeeting.IMeshKey[],
  contacts: readonly IMeetingPoseContact[],
  anchors: readonly IMeetingPoseAnchor[],
): IMeetingPoseSolution {
  const postures: readonly IAutoMovieMotionHumanPosture[] =
    keys.map(readHumanKeyPosture);
  function at({ role, bone }: IMeetingPoseJoint): IAutoMovieVector3 {
    return keys[role]!.bones[AutoMovieCoreBoneIndex[bone]]!.worldPosition;
  }
  const held: readonly IMotionGroupTerm.IPointRow[] = [
    ...contacts.map(
      ({ a, b, offset }: IMeetingPoseContact): IMotionGroupTerm.IPointRow => ({
        entries: [
          { member: a.role, link: a.bone, weight: 1 },
          { member: b.role, link: b.bone, weight: -1 },
        ],
        target: offset ?? AutoMovieCoreVector3.subtract(at(a), at(b)),
      }),
    ),
    ...anchors.map(
      ({ role, bone, point }: IMeetingPoseAnchor): IMotionGroupTerm.IPointRow => ({
        entries: [{ member: role, link: bone, weight: 1 }],
        target: point,
      }),
    ),
  ];
  const points: readonly IInteractionMeshPoint[] = keys.flatMap(
    (
      { bones }: IAutoMovieMotionHumanMeeting.IMeshKey,
      member: number,
    ): IInteractionMeshPoint[] =>
      MESH_BONES.flatMap(
        (bone: AutoMovieHumanoidBone): IInteractionMeshPoint[] => {
          const index: number = AutoMovieCoreBoneIndex[bone];
          const resolved: IAutoMovieResolvedBone | undefined = bones[index];
          return resolved === undefined || bodies[member]!.bones[index] === undefined
            ? []
            : [{ member, link: bone, place: resolved.worldPosition }];
        },
      ),
  );

  const declaration: string = JSON.stringify([postures, held, points]);
  const known: IKnown[] = SOLVED.get(bodies[0]!) ?? [];
  SOLVED.set(bodies[0]!, known);
  const found: IKnown | undefined = known.find(
    (each: IKnown): boolean =>
      each.declaration === declaration &&
      each.bodies.length === bodies.length &&
      each.bodies.every(
        (body: IAutoMovieMotionHumanBody, role: number): boolean =>
          body === bodies[role],
      ),
  );
  if (found !== undefined) return found.solution;

  const people: readonly ReturnType<typeof createHumanGroupMember>[] =
    postures.map((posture: IAutoMovieMotionHumanPosture, role: number) =>
      createHumanGroupMember(bodies[role]!, posture, VARIABLES),
    );
  const solved: IMotionGroupSolution = solveMotionGroup({
    members: people.map(({ member }) => member),
    start: [people.map(({ start }) => start)],
    terms: [
      ...held.map(
        (row: IMotionGroupTerm.IPointRow, i: number): IMotionGroupTerm => ({
          type: "points",
          role: "constraint",
          path:
            i < contacts.length
              ? `contacts[${i}]`
              : `anchors[${i - contacts.length}]`,
          first: 0,
          last: 0,
          weight: 1,
          rows: [row],
        }),
      ),
      {
        type: "points",
        role: "cost",
        path: "pose",
        first: 0,
        last: 0,
        weight: MESH_WEIGHT,
        rows: createInteractionMeshRows(points),
      },
      ...people.map(
        ({ start }, member: number): IMotionGroupTerm => ({
          type: "prefer",
          path: "pose",
          first: 0,
          last: 0,
          quantity: "value",
          member,
          targets: start.map((target: number, variable: number) => ({
            variable,
            target,
            weight: KEPT_WEIGHT,
          })),
        }),
      ),
    ],
  });
  const solution: IMeetingPoseSolution = {
    postures: people.map(({ write }, role: number) =>
      write(solved.values[0]![role]!),
    ),
    violations: solved.violations,
  };
  known.push({ bodies, declaration, solution });
  return solution;
}

/** A joint of one role, by its place among the roles. */
export interface IMeetingPoseJoint {
  readonly role: number;
  readonly bone: AutoMovieHumanoidBone;
}

/** Two joints kept together. */
export interface IMeetingPoseContact {
  readonly a: IMeetingPoseJoint;
  readonly b: IMeetingPoseJoint;

  /** First joint minus second, metres; the key pose's own when absent. */
  readonly offset?: IAutoMovieVector3;
}

/** A joint held at a point of the pose's frame. */
export interface IMeetingPoseAnchor extends IMeetingPoseJoint {
  readonly point: IAutoMovieVector3;
}

/** A key pose fitted to its performers. */
export interface IMeetingPoseSolution {
  /** Each role's posture in the pose's frame. */
  readonly postures: readonly IAutoMovieMotionHumanPosture[];

  /** What the fit leaves unmet, named from the declaration. */
  readonly violations: readonly IMotionViolation[];
}

/** A solution and what it was made from. */
interface IKnown {
  readonly bodies: readonly IAutoMovieMotionHumanBody[];
  readonly declaration: string;
  readonly solution: IMeetingPoseSolution;
}

/** The solutions by the first role's body. */
const SOLVED: WeakMap<IAutoMovieMotionHumanBody, IKnown[]> = new WeakMap();

/** `InteractionMeshRetargeter.laplacian_weights`. */
const MESH_WEIGHT: number = 10;

/** `InteractionMeshRetargeter.smooth_weight`. */
const KEPT_WEIGHT: number = 0.2;

/** A free root and every joint angle of a whole-body fit. */
const VARIABLES: readonly IAutoMovieMotionHumanJacobian.IVariable[] = [
  { kind: "heading", axis: "yaw" },
  ...HUMAN_FIT_VARIABLES_BODY,
];

/** The joints the mesh spans (`JOINTS_MAPPING`): the hips and all that turn. */
const MESH_BONES: readonly AutoMovieHumanoidBone[] = [
  ...new Set<AutoMovieHumanoidBone>([
    "hips",
    ...HUMAN_FIT_ANGLES.map(([bone]): AutoMovieHumanoidBone => bone),
  ]),
];
