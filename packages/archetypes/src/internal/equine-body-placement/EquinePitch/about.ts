import type { IPivot } from "./IPivot";
import type { ITilt } from "./ITilt";

/**
 * The root's offset and the pitch when the trunk is turned by an angle about
 * a lateral pivot axis.
 * Parameter pivot: The pivot axis in model metres.
 * Parameter angle: Radians, positive nose-up.
 * Returns: The tilt.
 */
export function about(pivot: IPivot, angle: number): ITilt {
  return {
    y: pivot.y * (1 - Math.cos(angle)) - pivot.z * Math.sin(angle),
    z: pivot.y * Math.sin(angle) + pivot.z * (1 - Math.cos(angle)),
    pitch: angle,
  };
}
