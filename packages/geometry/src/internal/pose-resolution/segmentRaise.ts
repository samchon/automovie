import type {
  AutoMovieHumanoidBone,
  IAutoMovieJointFollow,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieGeometryQuaternion as Q } from "../../math/algebra/AutoMovieGeometryQuaternion";
import { AutoMovieGeometryVector3 as V } from "../../math/algebra/AutoMovieGeometryVector3";

/**
 * Angle of a follow's carried segment from its direction `from`, in degrees.
 *
 * @param follow The follow whose segment is read.
 * @param bones The resolved pose, with both ends of the segment.
 * @param carried Turn of the frame that carries `from`, from rest to the pose.
 */
export function segmentRaise(
  { of, toward, from }: Pick<IAutoMovieJointFollow, "of" | "toward" | "from">,
  bones: readonly IAutoMovieResolvedBone[],
  carried: IAutoMovieQuaternion = Q.identity(),
): number {
  function originOf(name: AutoMovieHumanoidBone): IAutoMovieVector3 {
    return bones.find(({ bone }): boolean => bone === name)!.worldPosition;
  }
  const along: IAutoMovieVector3 = V.subtract(originOf(toward), originOf(of));
  return (V.angleBetween(along, Q.rotateVector(carried, from)) * 180) / Math.PI;
}
