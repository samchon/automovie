import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRotationOperations as R,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  AutoMovieHumanSide,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieVector3 as Point,
} from "@automovie/interface";

// Work in the performer's frame (+X left, +Z forward). The grip fixes the
// wrist in the bundle. Place the nape over the bent elbow at its entered
// height, with the forearm level across the body. The two right triangles
// determine the rise above the elbow and the forward shoulder radius.
// The pole selects this triangle in the shared two-link fit (ozz-animation
// 744eb9d, src/animation/runtime/ik_two_bone_job.cc:222-297 and
// test/animation/runtime/ik_two_bone_job_tests.cc:264-334).
export function cradlePose(
  side: AutoMovieHumanSide,
  shoulder: Point,
  elbow: Point,
  hand: Point,
  wrist: Frame,
  nape: Frame,
) {
  const upper: number = V.distance(shoulder, elbow);
  const lower: number = V.distance(elbow, hand);
  const ray: Point = V.subtract(nape.position, wrist.position);
  const span: number = V.length(ray);
  if (!(lower > 0 && span > lower && span <= Number.MAX_VALUE)) return null;
  const rise: number = span *
    Math.sqrt((span - lower) / span * (1 + lower / span));
  const drop: number = shoulder.y - elbow.y + rise;
  if (!(drop > 0 && drop < upper && upper <= Number.MAX_VALUE)) return null;
  const radius: number = upper *
    Math.sqrt((upper - drop) / upper * (1 + drop / upper));
  const middle: Point = {
    x: shoulder.x,
    y: shoulder.y - drop,
    z: shoulder.z + radius,
  };
  const across: number = side === "left" ? lower : -lower;
  const target: Point = { x: middle.x - across, y: middle.y, z: middle.z };

  // Fix the remaining roll by turning the nape surface as far down as
  // possible. Only the opposite palm bears here. The elbow is a joint
  // centre and supplies no skin contact or load measurement.
  const up: Point = { x: 0, y: 1, z: 0 };
  const normal: Point = Q.rotateVector(nape.rotation, up);
  const axis: Point = V.normalize(ray);
  const tangent: Point = V.cross(axis, normal);
  const direction: Point = V.normalize({ x: across, y: rise, z: 0 });
  if (
    !(V.length(tangent) > 0 &&
    radius > 0 &&
    V.length(target) <= Number.MAX_VALUE)
  )
    return null;
  const rotation: Frame["rotation"] = R.aimPlane(
    axis,
    V.normalize(tangent),
    direction,
    V.normalize(V.cross(up, direction)),
    0,
  );
  if (!(Q.rotateVector(rotation, normal).y < 0)) return null;
  const bundle: Frame = {
    rotation,
    position: V.subtract(target, Q.rotateVector(rotation, wrist.position)),
  };
  // The palm's +Y opposes the surface. Its +Z (fingers) points headward
  // along the tangent, leaving the supporting wrist on the seat side.
  const palm: Frame = {
    position: nape.position,
    rotation: R.aimPlane(
      up,
      { x: 0, y: 0, z: 1 },
      V.scale(normal, -1),
      V.normalize(V.cross(normal, tangent)),
      0,
    ),
  };
  return {
    bundle,
    middle,
    radius,
    palm,
    hand: Rigid.prepareCompose(bundle)(wrist),
  };
}
