import type { IEquinePitchPivot } from "./IEquinePitchPivot";
import type { IEquinePitchTilt } from "./IEquinePitchTilt";

/**
 * The root's offset and the pitch when the trunk is turned by an angle about
 * a lateral pivot axis.
 * Parameter pivot: The pivot axis in model metres.
 * Parameter angle: Radians, positive nose-up.
 * Returns: The tilt.
 */
export function aboutEquinePitch(pivot: IEquinePitchPivot, angle: number): IEquinePitchTilt {
  return {
    y: pivot.y * (1 - Math.cos(angle)) - pivot.z * Math.sin(angle),
    z: pivot.y * Math.sin(angle) + pivot.z * (1 - Math.cos(angle)),
    pitch: angle,
  };
}
