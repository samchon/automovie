import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRotationOperations as R,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieRigidTransform as Frame,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

// ozz-animation 744eb9d99f60, src/animation/runtime/ik_two_bone_job.cc:225-297,
// test/animation/runtime/ik_two_bone_job_tests.cc:264. The hip-to-contact ray
// and the opposing normal specify the thigh plane. Rotate the entered knee
// with that plane in rider coordinates. The fitted material must still meet.
export function mountBend(
  hip: Vector,
  knee: Vector,
  thigh: Frame,
  flank: Frame,
) {
  const from: Vector = V.subtract(thigh.position, hip);
  const to: Vector = V.subtract(flank.position, hip);
  const a: Vector = V.cross(
    from,
    Q.rotateVector(thigh.rotation, { x: 0, y: 1, z: 0 }),
  );
  const b: Vector = V.cross(
    to,
    Q.rotateVector(flank.rotation, { x: 0, y: -1, z: 0 }),
  );
  if (
    ![from, to, a, b].map((v) => V.length(v)).every((n) => n > 0 && n <= Number.MAX_VALUE)
  )
    return undefined;
  const turn = R.aimPlane(
    V.normalize(from),
    V.normalize(a),
    V.normalize(to),
    V.normalize(b),
    0,
  );
  const rotate = Q.prepareSlerp(Q.identity(), turn);
  const offset: Vector = V.subtract(knee, hip);
  return (phase: number): Vector => V.add(
    hip,
    Q.rotateVector(rotate(phase), offset),
  );
}
