import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRotationOperations as R,
  AutoMovieGeometryMotionSampling as Sampling,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieRigidTransform as Frame,
  IAutoMovieVector3 as Point,
} from "@automovie/interface";

// A straight wrist path across the body can pass through its elbow pole,
// reversing the bend. Rotate the wrist ray and its pole together, so their
// cross product cannot vanish. A straight entry leaves the plane free:
// transport the destination plane back along the shortest arc.
// ozz-animation 744eb9d, src/animation/runtime/ik_two_bone_job.cc:222-297,
// test/animation/runtime/ik_two_bone_job_tests.cc:264-334. Rotation sampling:
// Drake a09e1934, common/trajectories/piecewise_quaternion.cc:128-147
// and test/piecewise_quaternion_test.cc (orientation at knots and inside).
export function prepareCradleReach(
  start: number, held: number, shoulder: Point,
  from: Frame, pole: Point, to: Frame, bend: Point,
) {
  const first: Point = V.subtract(from.position, shoulder);
  const last: Point = V.subtract(to.position, shoulder);
  const initial: number = V.length(first);
  const final: number = V.length(last);
  const normal: Point = V.cross(first, V.subtract(pole, shoulder));
  const desired: Point = V.cross(last, V.subtract(bend, shoulder));
  if (
    !(initial > 0 &&
    final > 0 &&
    initial + final <= Number.MAX_VALUE &&
    V.length(desired) > 0)
  )
    return null;
  const turn: Frame["rotation"] = V.length(normal) === 0
    ? R.shortestArcBetween(first, last)
    : R.aimPlane(
        V.normalize(first),
        V.normalize(normal),
        V.normalize(last),
        V.normalize(desired),
        0,
      );
  const rotate = Q.prepareSlerp(Q.inverse(turn), Q.identity());
  const orient = Q.prepareSlerp(from.rotation, to.rotation);
  const direction: Point = V.normalize(last);
  const offset: Point = V.subtract(bend, shoulder);
  const { share } = Sampling.prepareMinimumJerk();
  const duration: number = held - start;
  return {
    wrist(second: number): Frame {
      if (second <= start) return from;
      const t: number = share((second - start) / duration);
      const ray: Point = Q.rotateVector(rotate(t), direction);
      return {
        position: V.addScaled(shoulder, ray, initial + (final - initial) * t),
        rotation: orient(t),
      };
    },
    pole(second: number): Point {
      return V.add(
        shoulder,
        Q.rotateVector(rotate(share((second - start) / duration)), offset),
      );
    },
  };
}
