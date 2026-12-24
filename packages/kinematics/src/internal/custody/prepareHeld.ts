import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRotationOperations as R,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieRigidTransform as Frame,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

// openMVG 64508e39032b9edba649c20e6065b725b77317e9
// src/third_party/eigen/Eigen/src/Geometry/Umeyama.h:114-161.
// The centered two-point covariance has rank one. Its optimal rigid fit
// aligns the grip axis, then maps the centroid exactly, without scaling.
// ozz-animation 744eb9d99f606eda849acb0b1204f7a3dc20bca1
// src/animation/runtime/ik_aim_job.cc:114-173. Use the shortest swing from
// the two hand orientations' midpoint to retain the free twist.
export function prepareHeld(
  first: Frame,
  second: Frame,
): (left: Frame, right: Frame) => Frame {
  const a: IAutoMovieVector3 = Rigid.inverse(first).position;
  const b: IAutoMovieVector3 = Rigid.inverse(second).position;
  const center: IAutoMovieVector3 = V.mean([a, b]);
  const axis: IAutoMovieVector3 = V.subtract(b, a);
  return (left, right) => {
    const reference: IAutoMovieQuaternion = Q.prepareSlerp(
      Q.multiply(left.rotation, first.rotation),
      Q.multiply(right.rotation, second.rotation),
    )(0.5);
    const direction: IAutoMovieVector3 = V.subtract(
      right.position,
      left.position,
    );
    const rotation: IAutoMovieQuaternion =
      V.length(axis) === 0 || V.length(direction) === 0
        ? reference
        : Q.normalize(
            Q.multiply(
              R.shortestArcBetween(Q.rotateVector(reference, axis), direction),
              reference,
            ),
          );
    return {
      position: V.subtract(
        V.mean([left.position, right.position]),
        Q.rotateVector(rotation, center),
      ),
      rotation,
    };
  };
}
