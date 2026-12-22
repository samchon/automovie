import {
  AutoMovieGeometryMath as MathOps,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type { IAutoMovieRigidTransform as Frame, IAutoMovieVector3 as Vector } from "@automovie/interface";

/**
 * Lay a sole flat on a surface with the heading that it has.
 *
 * @param surface Its +Y is the normal.
 * @param sole Its +Y points out of the foot.
 * @param point The place under the sole. Without one the sole goes straight along the normal.
 */
export function laySole(surface: Frame, sole: Frame, point?: Vector): Frame {
  const normal: Vector = Q.rotateVector(surface.rotation, { x: 0, y: 1, z: 0 });
  const inward: Vector = Q.rotateVector(sole.rotation, { x: 0, y: -1, z: 0 });
  return {
    position: point ??
      V.addScaled(sole.position, normal, V.dot(V.subtract(surface.position, sole.position), normal)),
    rotation: Q.multiply(MathOps.rotationBetween(inward, normal), sole.rotation),
  };
}
