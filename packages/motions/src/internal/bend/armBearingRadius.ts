import {
  AutoMovieCoreBoneIndex,
  AutoMovieCorePhysics,
  AutoMovieCoreRigidTransform,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
} from "@automovie/interface";

/**
 * Inradius about the upper arm's axis in the plane where the palm rests.
 * A hull plane cuts the section at its slack divided by the length of its
 * projected normal. This keeps the taper and ignores axial end caps, even
 * for a palm centred at the elbow. Use the measured radius for a body
 * without a hull enclosing this part of the axis.
 */
export function armBearingRadius(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  along: number,
): number {
  const end = body.bones[AutoMovieCoreBoneIndex[`${side}LowerArm`]]!;
  const axis = AutoMovieCoreVector3.normalize(end.rest.translation);
  const point = AutoMovieCoreVector3.scale(axis, along);
  let radius: number = 0;
  for (const segment of body.colliders.segments) {
    if (segment.bone !== `${side}UpperArm`) continue;
    const place = AutoMovieCoreRigidTransform.prepareCompose({
      position: segment.offset,
      rotation: segment.rotation,
    });
    for (const shape of segment.shapes) {
      if (shape.kind !== "hull") continue;
      const frame = place(shape.transform);
      const center = AutoMovieCoreRigidTransform.prepareLocalPoint(frame)(
        point,
      );
      const direction = AutoMovieCoreRigidTransform.prepareLocalDirection(frame)(
        axis,
      );
      const hull = AutoMovieCorePhysics.physicalShapeHull(shape);
      let limit: number = Infinity;
      for (const { normal, offset } of hull.faces) {
        const slack = offset - AutoMovieCoreVector3.dot(normal, center);
        if (slack < -hull.tolerance) {
          limit = 0;
          break;
        }
        const norm = AutoMovieCoreVector3.length(
          AutoMovieCoreVector3.cross(normal, direction),
        );
        if (norm * hull.radius > hull.tolerance)
          limit = Math.min(limit, slack / norm);
      }
      if (Number.isFinite(limit)) radius = Math.max(radius, limit);
    }
  }
  return radius || body.measure.upperArmRadius;
}
