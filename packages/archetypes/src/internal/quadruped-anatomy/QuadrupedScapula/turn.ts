import type { IJoint } from "./IJoint";
import type { IPlanar } from "./IPlanar";

/**
 * The turn about +X taking the rest offset's direction to a planar direction.
 */
export function turn(joint: IJoint, toward: IPlanar): number {
  const y: number = joint.glenoid.y - joint.pivot.y;
  const z: number = joint.glenoid.z - joint.pivot.z;
  return Math.atan2(y * toward.z - z * toward.y, y * toward.y + z * toward.z);
}
