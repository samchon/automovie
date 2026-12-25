import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { Vector3 } from "three";

/**
 * Compose imported TRS without decomposing shear or normalizing the source.
 * Both import paths compare the same rest components exactly. Keep Geometry's
 * grouped cross product when rotating a scaled offset.
 */
export function composeLocalTransform(
  parent: IAutoMovieTransform,
  child: IAutoMovieTransform,
): IAutoMovieTransform {
  const offset: Vector3 = new Vector3().copy(child.translation).multiply(
    parent.scale,
  );
  const scale: Vector3 = new Vector3().copy(child.scale).multiply(parent.scale);
  const rotated: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(
    parent.rotation,
    offset,
  );
  return {
    translation: AutoMovieGeometryVector3.add(parent.translation, rotated),
    rotation: AutoMovieGeometryQuaternion.multiply(
      parent.rotation,
      child.rotation,
    ),
    scale: { x: scale.x, y: scale.y, z: scale.z },
  };
}
