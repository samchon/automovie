import type { ITilt } from "./ITilt";
import type { IPivot } from "./IPivot";

/**
 * How far a tilt moves a point of the trunk forward.
 * Parameter tilt: The tilt.
 * Parameter point: The point, model metres.
 * Returns: The fore-aft displacement in the trajectory's frame, metres, positive
 * forward.
 */
export function shift(tilt: ITilt, point: IPivot): number {
  return (
    tilt.z -
    point.y * Math.sin(tilt.pitch) +
    point.z * (Math.cos(tilt.pitch) - 1)
  );
}
