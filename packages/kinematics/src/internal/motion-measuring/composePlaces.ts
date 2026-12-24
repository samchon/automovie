import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type { IAutoMovieRigidTransform } from "@automovie/interface";

/** Place `inner`, which is stated in `outer`, in what `outer` is stated in. */
export function composePlaces(
  outer: IAutoMovieRigidTransform,
  inner: IAutoMovieRigidTransform,
): IAutoMovieRigidTransform {
  const { multiply, normalize, rotateVector } = AutoMovieGeometryQuaternion;
  return {
    position: AutoMovieGeometryVector3.add(
      outer.position,
      rotateVector(outer.rotation, inner.position),
    ),
    rotation: normalize(multiply(outer.rotation, inner.rotation)),
  };
}
