import type { IAutoMovieSoftColliderSphere } from "@automovie/interface";

import type { SoftBodyEscape } from "./SoftBodyEscape";

/**
 * Prepare the radial escape from a sphere, with the original centre fallback
 * when no radial direction exists.
 */
export function prepareEscapeSphere(
  collider: IAutoMovieSoftColliderSphere,
): SoftBodyEscape {
  const { center, radius }: IAutoMovieSoftColliderSphere = collider;
  return (predicted: Float64Array<ArrayBufferLike>, base: number): void => {
    const dx: number = predicted[base] - center.x;
    const dy: number = predicted[base + 1] - center.y;
    const dz: number = predicted[base + 2] - center.z;
    const length: number = Math.sqrt(dx * dx + dy * dy + dz * dz);
    if (length >= radius) return;
    if (length === 0) {
      // A particle exactly at the centre has no radius to escape along. It leaves
      // upward, which is where furniture pushes fabric in a gravity field, and it
      // is stated rather than left to whichever axis happened to be first.
      predicted[base + 1] = center.y + radius;
      return;
    }
    const factor: number = radius / length;
    predicted[base] = center.x + dx * factor;
    predicted[base + 1] = center.y + dy * factor;
    predicted[base + 2] = center.z + dz * factor;
  };
}
