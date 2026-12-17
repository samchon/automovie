import type { IAutoMovieModelJoint } from "@automovie/interface";

import { AutoMovieArchetypeQuadrupedBody } from "../../animals/domestic/AutoMovieArchetypeQuadrupedBody";
import { CANINE_JOINT_ANGLES } from "./CANINE_JOINT_ANGLES";
import type { IDeclareQuadrupedBodyProps } from "./IDeclareQuadrupedBodyProps";
import { QUADRUPED_SKELETON_BONES } from "./QUADRUPED_SKELETON_BONES";
import { QUADRUPED_SKELETON_PARENTS } from "./QUADRUPED_SKELETON_PARENTS";
import { rangesQuadrupedJoints } from "./rangesQuadrupedJoints";

/**
 * A ball joint at the upper end of every bone but the trunk, under the bone's
 * own id. It twists about the bone and flexes about the animal's left.
 */
export function declareQuadrupedJoints({
  body,
  angles,
  carried,
  ears,
}: IDeclareQuadrupedBodyProps): readonly IAutoMovieModelJoint<AutoMovieArchetypeQuadrupedBody.Bone>[] {
  const ranges: ReturnType<typeof rangesQuadrupedJoints> =
    rangesQuadrupedJoints(body.stance, angles ?? CANINE_JOINT_ANGLES);
  const eared: boolean = ears === true || body.head.ears !== undefined;
  const face: Readonly<
    Record<AutoMovieArchetypeQuadrupedBody.FaceBone, boolean>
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
      if (
        parent === null ||
        face[bone as AutoMovieArchetypeQuadrupedBody.FaceBone] === false
      )
        return [];
      return [
        {
          ...ranges[bone],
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
