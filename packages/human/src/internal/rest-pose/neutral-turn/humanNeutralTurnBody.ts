import { AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanJointCentres,
  IAutoMovieHumanNeutralBody,
} from "@automovie/interface";

import { humanSegmentFrameUnit } from "../../kinematics/segment-frame/humanSegmentFrameUnit";

/**
 * A body's bind skeleton as the neutral pieces read it.
 *
 * @param joints The bind skeleton.
 * @returns The readers over it.
 */
export function humanNeutralTurnBody(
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
      return humanSegmentFrameUnit(
        AutoMovieGeometrySolidVector.sub(j.toward, j.position),
      );
    },
    between: (from: string, to: string): AutoMovieVector3Tuple =>
      AutoMovieGeometrySolidVector.sub(
        byBone.get(to)!.position,
        byBone.get(from)!.position,
      ),
  };
}
