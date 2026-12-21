import {
  AutoMovieGeometryPhysicalShapeRay as Ray,
  AutoMovieGeometryPhysics as Physics,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRotationOperations as Rotation,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerFinding,
  AutoMovieHumanoidBone,
  IAutoMovieMotionFrameTargetSegmentSkin,
  IAutoMovieResult,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import { motionFailure } from "../motion/motionFailure";
import type { IRig } from "../performance/retainedRigs";

/** Cast toward the segment and point the tangent toward its child. */
export function segmentSocket(
  rig: IRig, target: IAutoMovieMotionFrameTargetSegmentSkin, action: string,
): IAutoMovieResult<{ bone: AutoMovieHumanoidBone; frame: Frame }, IAutoMovieCompilerFinding, null> {
  const link = target.bone;
  const hand = rig.measures?.get("hand");
  const child = rig.skeleton?.bones.find((bone) => bone.bone === target.child && bone.parent === link);
  const shapes = (rig.geometry ?? rig.segments ?? rig.profile)?.segments.find((segment) => segment.bone === link)?.shapes;
  if (!hand || !child || !shapes?.length)
    return motionFailure("motion.bear", "reference", link, "a measured hand and segment",
      "The child, segment colliders or hand length are missing.", [action, link]);
  // Cast from the support plane toward the chosen station on the segment.
  const axis: Vector = child.rest.translation;
  const length: number = V.length(axis);
  const up: Vector = { x: 0, y: 1, z: 0 };
  const magnitude = V.length(target.outward);
  const inset = hand * target.inset;
  if (!(magnitude > 0 && Number.isFinite(magnitude) && length > 0 && inset >= 0 && inset <= length))
    return motionFailure("motion.bear", "range", inset, "a segment station and outward direction",
      "The ray is degenerate or the station lies outside the segment.", [action, link]);
  const front: Vector = V.normalize(target.outward);
  const origin: Frame = { position: { x: 0, y: 0, z: 0 }, rotation: Q.identity() };
  const point: Vector = V.scale(axis, 1 - inset / length);
  let top: number = -Infinity;
  const fields = shapes.map((shape) => {
    top = Math.max(top, Physics.preparePhysicalShapeSpan(shape)(origin, front)[1]);
    return Physics.preparePhysicalShapeSegmentDistance(shape)(origin);
  });
  const depth = top - V.dot(point, front);
  const hit = depth > 0 && Number.isFinite(depth)
    ? Ray.cast((p) => {
      let distance: number = Infinity;
      for (const field of fields) distance = Math.min(distance, field(p, p));
      return { distance };
    }, V.addScaled(point, front, depth), V.scale(front, -1), depth) : undefined;
  if (!hit || !(V.length(V.cross(hit.normal, axis)) > 0))
    return motionFailure("motion.bear", "base", link, "a transverse segment surface",
      "No skin frame was found at the requested station.", [action, link]);
  const transform: Frame = { position: hit.point, rotation: Rotation.aimPlane(up, { x: 0, y: 0, z: 1 }, hit.normal, axis, 0) };
  return { success: true, value: { bone: link, frame: transform } };
}
