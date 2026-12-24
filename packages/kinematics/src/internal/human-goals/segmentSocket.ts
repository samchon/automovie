import {
  AutoMovieGeometryPhysics as Physics,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryPhysicalShapeRay as Ray,
  AutoMovieGeometryRotationOperations as Rotation,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieCompilerFinding,
  IAutoMovieMotionFrameTargetSegmentSkin,
  IAutoMovieResult,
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
  const child = rig.skeleton?.bones.find(
    (bone) => bone.bone === target.child && bone.parent === link,
  );
  const shapes = (rig.geometry ?? rig.segments ?? rig.profile)?.segments.find(
    (segment) => segment.bone === link,
  )?.shapes;
  if (!hand || !child || !shapes?.length)
    return motionFailure("motion.bear", "reference", link, "a measured hand and segment",
      "The child, segment colliders or hand length are missing.", [action, link]);
  // Cast from the support plane toward the chosen station on the segment.
  const axis: Vector = child.rest.translation;
  const length: number = V.length(axis);
  const up: Vector = { x: 0, y: 1, z: 0 };
  const magnitude = V.length(target.outward);
  const inset = hand * target.inset;
  if (
    !(magnitude > 0 &&
    Number.isFinite(magnitude) &&
    length > 0 &&
    inset >= 0 &&
    inset <= length)
  )
    return motionFailure("motion.bear", "range", inset, "a segment station and outward direction",
      "The ray is degenerate or the station lies outside the segment.", [action, link]);
  const front: Vector = V.normalize(target.outward);
  const origin: Frame = {
    position: { x: 0, y: 0, z: 0 },
    rotation: Q.identity(),
  };
  const point: Vector = V.scale(axis, 1 - inset / length);
  let top: number = -Infinity;
  const casts: Ray.Cast[] = shapes.map((shape) => {
    top = Math.max(top, Physics.preparePhysicalShapeSpan(shape)(origin, front)[1]);
    return Ray.prepare(shape)(origin);
  });
  const depth = top - V.dot(point, front);
  let hit: Ray.IContact | undefined;
  if (depth > 0 && depth < Infinity) for (const cast of casts) {
    const met: Ray.IContact | undefined = cast(
      V.addScaled(point, front, depth),
      V.scale(front, -1),
      depth,
    );
    if (met && (!hit || met.distance < hit.distance)) hit = met;
  }
  if (!hit || !(V.length(V.cross(hit.normal, axis)) > 0))
    return motionFailure("motion.bear", "base", link, "a transverse segment surface",
      "No skin frame was found at the requested station.", [action, link]);
  const transform: Frame = {
    position: hit.point,
    rotation: Rotation.aimPlane(up, { x: 0, y: 0, z: 1 }, hit.normal, axis, 0),
  };
  return { success: true, value: { bone: link, frame: transform } };
}
