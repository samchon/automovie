import type { AutoMovieVector3Tuple, IAutoMovieHumanJointCentres, IAutoMovieHumanNeutralBody } from "@automovie/interface";
import { AutoMovieHumanSkeletonMath } from "../../../skeleton/AutoMovieHumanSkeletonMath";

export function body(
  joints: readonly IAutoMovieHumanJointCentres.IJoint[],
): IAutoMovieHumanNeutralBody {
  const byBone: Map<string, IAutoMovieHumanJointCentres.IJoint> = new Map(
    joints.map(
      (
        j: IAutoMovieHumanJointCentres.IJoint,
      ): [string, IAutoMovieHumanJointCentres.IJoint] => [j.bone, j],
    ),
  );
  return {
    byBone,
    direction: (bone: string): AutoMovieVector3Tuple => {
      const j: IAutoMovieHumanJointCentres.IJoint = byBone.get(bone)!;
      return AutoMovieHumanSkeletonMath.unit(
        AutoMovieHumanSkeletonMath.sub(j.toward, j.position),
      );
    },
    between: (from: string, to: string): AutoMovieVector3Tuple =>
      AutoMovieHumanSkeletonMath.sub(
        byBone.get(to)!.position,
        byBone.get(from)!.position,
      ),
  };
}
