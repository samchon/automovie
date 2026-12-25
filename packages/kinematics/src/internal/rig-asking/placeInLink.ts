import { AutoMovieGeometryRotationVectorOperations } from "@automovie/geometry";
import type {
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

/** Carry a point of a frame that is fixed in a link into the frame of the link. */
export function placeInLink(
  { position, rotation }: IAutoMovieRigidTransform,
  point: IAutoMovieVector3,
): IAutoMovieVector3 {
  const out: Float64Array = new Float64Array(3);
  AutoMovieGeometryRotationVectorOperations.turnVector(
    Float64Array.of(rotation.x, rotation.y, rotation.z, rotation.w),
    0,
    point.x,
    point.y,
    point.z,
    out,
    0,
  );
  return {
    x: position.x + out[0]!,
    y: position.y + out[1]!,
    z: position.z + out[2]!,
  };
}
