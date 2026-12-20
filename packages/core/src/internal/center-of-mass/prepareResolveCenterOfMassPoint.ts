import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type {
  IAutoMovieResolveCenterOfMass,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";

const rotateVector = AutoMovieGeometryQuaternion.rotateVector;

export function prepareResolveCenterOfMassPoint(
  segment: IAutoMovieResolveCenterOfMass.ISegment,
): (bone: IAutoMovieResolvedBone) => IAutoMovieVector3 {
  const local: IAutoMovieVector3 = segment.point;
  return (bone: IAutoMovieResolvedBone): IAutoMovieVector3 => {
    const origin: IAutoMovieVector3 = bone.worldPosition;
    const posed: IAutoMovieVector3 = rotateVector(bone.worldRotation, local);
    posed.x = origin.x + posed.x;
    posed.y = origin.y + posed.y;
    posed.z = origin.z + posed.z;
    return posed;
  };
}
