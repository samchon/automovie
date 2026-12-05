import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IQuadrupedScapulaJoint } from "./IQuadrupedScapulaJoint";

/**
 * The shoulder joint after turning the blade by an angle about model X.
 * Parameter joint: The blade at rest.
 * Parameter angle: The turn, radians, right-handed about +X.
 * Returns: The moved shoulder joint.
 */
export function glenoidQuadrupedScapula(joint: IQuadrupedScapulaJoint, angle: number): IAutoMovieVector3 {
  const y: number = joint.glenoid.y - joint.pivot.y;
  const z: number = joint.glenoid.z - joint.pivot.z;
  const c: number = Math.cos(angle);
  const s: number = Math.sin(angle);
  return {
    x: joint.glenoid.x,
    y: joint.pivot.y + y * c - z * s,
    z: joint.pivot.z + y * s + z * c,
  };
}
