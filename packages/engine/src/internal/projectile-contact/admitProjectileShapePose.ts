import type { IAutoMovieRigidTransform } from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";

/**
 * Admit a sampled rigid frame before the actual shape query uses it. The
 * returned borrowed metre translation and normalized rotation describe the
 * sampled pose; a materially non-unit rotation throws RangeError,
 * even at a claimed clearance endpoint. Admitting individual poses
 * establishes no bound between them.
 * Parameter frame: A sampled parent pose in world metres.
 * Returns: The same translation with the rotation normalized.
 */
export function admitProjectileShapePose(
  frame: IAutoMovieRigidTransform,
): IAutoMovieRigidTransform {
  const q: IAutoMovieRigidTransform["rotation"] = frame.rotation;
  if (Math.abs(Math.hypot(q.x, q.y, q.z, q.w) - 1) > 1e-6)
    throw new RangeError(
      "Projectile shape departure needs a unit pose rotation.",
    );
  return {
    position: frame.position,
    rotation: AutoMovieEngineQuaternion.normalize(q),
  };
}
