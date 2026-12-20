import {
  AutoMovieGeometryPhysicalShapeRay as Ray,
  AutoMovieGeometryPhysics as Physics,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRotationOperations as Rotation,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerFinding,
  AutoMovieHumanSide,
  IAutoMovieResult,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import { motionFailure } from "../motion/motionFailure";
import type { IRig } from "../performance/retainedRigs";

/** The front skin half a hand above the knee, in the upper leg carrier. */
export function thighSocket(
  rig: IRig, side: AutoMovieHumanSide, action: string,
): IAutoMovieResult<{ bone: "leftUpperLeg" | "rightUpperLeg"; frame: Frame }, IAutoMovieCompilerFinding, null> {
  const link = `${side}UpperLeg` as const;
  const hand = rig.measures?.get("hand");
  const knee = rig.skeleton?.bones.find((bone) => bone.bone === `${side}LowerLeg` && bone.parent === link);
  const shapes = (rig.geometry ?? rig.segments ?? rig.profile)?.segments.find((segment) => segment.bone === link)?.shapes;
  if (!hand || !knee || !shapes?.length)
    return motionFailure("motion.bear", "reference", link, "a measured hand and thigh",
      "The knee, thigh colliders or hand length are missing.", [action, link]);
  // aae68a6b2c^ prepareHumanFrameAboveKnee and preparePointHumanLink.
  // Cast from the front support plane along local -Z to the thigh axis.
  const axis: Vector = knee.rest.translation;
  const length: number = V.length(axis);
  const up: Vector = { x: 0, y: 1, z: 0 };
  const front: Vector = { x: 0, y: 0, z: 1 };
  const origin: Frame = { position: { x: 0, y: 0, z: 0 }, rotation: Q.identity() };
  const point: Vector = V.scale(axis, 1 - hand / (2 * length));
  let top: number = -Infinity;
  const fields = shapes.map((shape) => {
    top = Math.max(top, Physics.preparePhysicalShapeSpan(shape)(origin, front)[1]);
    return Physics.preparePhysicalShapeSegmentDistance(shape)(origin);
  });
  const hit = length >= hand / 2 && top > point.z && Number.isFinite(top)
    ? Ray.cast((p) => {
      let distance: number = Infinity;
      for (const field of fields) distance = Math.min(distance, field(p, p));
      return { distance };
    }, { ...point, z: top }, V.scale(front, -1), top - point.z) : undefined;
  if (!hit || !(V.length(V.cross(hit.normal, axis)) > 0))
    return motionFailure("motion.bear", "base", link, "a front surface above the knee",
      "No thigh skin frame was found at half a hand length above the knee.", [action, link]);
  const transform: Frame = { position: hit.point, rotation: Rotation.aimPlane(up, front, hit.normal, axis, 0) };
  return { success: true, value: { bone: link, frame: transform } };
}
