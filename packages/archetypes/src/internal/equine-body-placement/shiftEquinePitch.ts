import type { IEquinePitchTilt } from "./IEquinePitchTilt";
import type { IEquinePitchPivot } from "./IEquinePitchPivot";

/**
 * How far a tilt moves a point of the trunk forward.
 * Parameter tilt: The tilt.
 * Parameter point: The point, model metres.
 * Returns: The fore-aft displacement in the trajectory's frame, metres, positive
 * forward.
 */
export function shiftEquinePitch(tilt: IEquinePitchTilt, point: IEquinePitchPivot): number {
  return (
    tilt.z -
    point.y * Math.sin(tilt.pitch) +
    point.z * (Math.cos(tilt.pitch) - 1)
  );
}
