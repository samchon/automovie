import type { AutoMovieVector3Tuple, IAutoMovieHumanJointCentres, IAutoMovieHumanNeutral } from "@automovie/interface";
import { AutoMovieHumanSkeletonMath } from "../../../skeleton/AutoMovieHumanSkeletonMath";

export function frames(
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
      const d: AutoMovieVector3Tuple = AutoMovieHumanSkeletonMath.unit(
        AutoMovieHumanSkeletonMath.sub(j.toward, j.position),
      );
      return {
        bone: j.bone,
        parent: j.parent,
        centre: j.position,
        end: j.tip ?? j.toward,
        axes: AutoMovieHumanSkeletonMath.boneAxes(j.bone, d, byBone),
      };
    },
  );
}
