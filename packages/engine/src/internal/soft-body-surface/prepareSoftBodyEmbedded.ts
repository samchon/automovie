import type {
  IAutoMovieSoftCollider,
  IAutoMovieSoftColliderBox,
  IAutoMovieSoftColliderPlane,
  IAutoMovieSoftColliderSphere,
  IAutoMovieVector3,
} from "@automovie/interface";

import {
  softVectorMagnitude,
} from "../soft-body-validation/softVectorMagnitude";

/**
 * Whether a point lies strictly inside one collider.
 */
export function prepareSoftBodyEmbedded(
  collider: IAutoMovieSoftCollider,
): (point: IAutoMovieVector3) => boolean {
  if (collider.kind === "plane") {
    const { normal, offset }: IAutoMovieSoftColliderPlane = collider;
    const length: number = softVectorMagnitude(normal);
    if (length === 0) return (): boolean => false;
    return (point: IAutoMovieVector3): boolean =>
      (normal.x * point.x + normal.y * point.y + normal.z * point.z) /
        length < offset;
  }
  if (collider.kind === "sphere") {
    const { center, radius }: IAutoMovieSoftColliderSphere = collider;
    return (point: IAutoMovieVector3): boolean => {
      const dx: number = point.x - center.x;
      const dy: number = point.y - center.y;
      const dz: number = point.z - center.z;
      return Math.sqrt(dx * dx + dy * dy + dz * dz) < radius;
    };
  }
  // A body capsule is actor-local until the primary pose is evaluated. Treating
  // its bone labels as world coordinates would invent an origin collider and
  // reject an otherwise valid authored rest mesh.
  if (collider.kind === "body-capsule") return (): boolean => false;
  const { min, max }: IAutoMovieSoftColliderBox = collider;
  return (point: IAutoMovieVector3): boolean =>
    point.x > min.x && point.x < max.x &&
    point.y > min.y && point.y < max.y &&
    point.z > min.z && point.z < max.z;
}
