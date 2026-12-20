import { AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanJointCentres,
  IAutoMovieHumanNeutral,
} from "@automovie/interface";

import { humanSegmentFrameUnit } from "../../kinematics/segment-frame/humanSegmentFrameUnit";
import { humanSkeletonMathBoneAxes } from "../../kinematics/skeleton-math/humanSkeletonMathBoneAxes";

/**
 * Every bone's segment frame at neutral: the joint centres and clinical axes
 * the pose fields turn about, which a limb lofted in its own frame reads.
 *
 * The frames are a function of the generated skeleton alone, derived from
 * the same centres the rig binds to, so a body that changes its skeleton
 * changes its frames and nothing else is stored.
 *
 * @param joints The skeleton at neutral, from {@link derive}.
 * @returns One frame per bone, parent before child.
 */
export function humanNeutralFrames(
  joints: readonly IAutoMovieHumanJointCentres.IJoint[],
): IAutoMovieHumanNeutral.IFrame[] {
  const byBone: Map<string, IAutoMovieHumanJointCentres.IJoint> = new Map(
    joints.map(
      (
        j: IAutoMovieHumanJointCentres.IJoint,
      ): [string, IAutoMovieHumanJointCentres.IJoint] => [j.bone, j],
    ),
  );
  return joints.map(
    (
      j: IAutoMovieHumanJointCentres.IJoint,
    ): IAutoMovieHumanNeutral.IFrame => {
      const d: AutoMovieVector3Tuple = humanSegmentFrameUnit(
        AutoMovieGeometrySolidVector.sub(j.toward, j.position),
      );
      return {
        bone: j.bone,
        parent: j.parent,
        centre: j.position,
        end: j.tip ?? j.toward,
        axes: humanSkeletonMathBoneAxes(j.bone, d, byBone),
      };
    },
  );
}
