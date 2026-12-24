import type {
  IAutoMovieModelJoint,
  IAutoMovieRigRange,
} from "@automovie/interface";

import { AutoMovieArchetypeQuadrupedBody } from "../../models/animals/domestic/AutoMovieArchetypeQuadrupedBody";
import type { IDeclareQuadrupedBodyProps } from "./IDeclareQuadrupedBodyProps";
import { QUADRUPED_BONE_JOINTS } from "./QUADRUPED_BONE_JOINTS";
import { QUADRUPED_SKELETON_BONES } from "./QUADRUPED_SKELETON_BONES";
import { QUADRUPED_SKELETON_PARENTS } from "./QUADRUPED_SKELETON_PARENTS";

/**
 * A ball joint at the upper end of every bone but the trunk, under the bone's
 * own id. It twists about the bone and flexes about the animal's left. An axis
 * whose range the author states keeps that one, and the others the animal's.
 */
export function declareQuadrupedJoints({
  body,
  joints,
  ranges: stated,
  carried,
  ears,
}: IDeclareQuadrupedBodyProps): readonly IAutoMovieModelJoint<AutoMovieArchetypeQuadrupedBody.Bone>[] {
  // An ear that points level or down hangs, however it is stated.
  const ear = (body.head.ears?.direction.y ?? 0) > 0 ? "ear" : "hangingEar";
  const eared: boolean = ears === true || body.head.ears !== undefined;
  const face: Readonly<Partial<
    Record<AutoMovieArchetypeQuadrupedBody.Bone, boolean>>
  > = {
    jaw: body.head.jaw !== undefined,
    lip: body.head.lip !== undefined,
    leftEar: eared,
    rightEar: eared,
  };
  return QUADRUPED_SKELETON_BONES.flatMap(
    (
      bone: AutoMovieArchetypeQuadrupedBody.Bone,
    ): IAutoMovieModelJoint<AutoMovieArchetypeQuadrupedBody.Bone>[] => {
      const parent: AutoMovieArchetypeQuadrupedBody.Bone | null =
        QUADRUPED_SKELETON_PARENTS[bone];
      if (bone === "trunk" || face[bone] === false) return [];
      const [joint, across] = QUADRUPED_BONE_JOINTS[bone];
      const { flexion, abduction, twist } = joints[joint === "ear" ? ear : joint];
      return [
        {
          flexion,
          abduction: across < 0 ? mirrored(abduction) : abduction,
          twist: across < 0 ? mirrored(twist) : twist,
          ...stated?.[bone],
          id: bone,
          kind: "ball",
          at: { part: bone, align: { y: "min" } },
          lateral: { x: 1, y: 0, z: 0 },
          carries: [bone, ...(carried?.[bone] ?? [])],
          rides: parent === "trunk" ? null : parent,
        },
      ];
    },
  );
}

/** The range of the joint on the other side of the body. */
function mirrored({ least, most }: IAutoMovieRigRange): IAutoMovieRigRange {
  return { least: 0 - most, most: 0 - least };
}
