import type { IQuadrupedScapulaJoint } from "./IQuadrupedScapulaJoint";
import type { IQuadrupedScapulaPlanar } from "./IQuadrupedScapulaPlanar";

/**
 * The turn about +X taking the rest offset's direction to a planar direction.
 */
export function turnQuadrupedScapula(
  joint: IQuadrupedScapulaJoint,
  toward: IQuadrupedScapulaPlanar,
): number {
  const y: number = joint.glenoid.y - joint.pivot.y;
  const z: number = joint.glenoid.z - joint.pivot.z;
  return Math.atan2(y * toward.z - z * toward.y, y * toward.y + z * toward.z);
}
