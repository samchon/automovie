import type { IAutoMovieVector3 } from "@automovie/interface";

import { HUMAN_FOOT_BEARING } from "../../posture/internal/HUMAN_FOOT_BEARING";

/*
 * Whether the support contact lies on the floor under its existing bearing
 * threshold. An unnamed target is the origin, as in the contact form.
 * Parameter aimed: The world-metre target, or null for an unnamed floor place.
 * Returns: The original target-height comparison to HumanFoot.BEARING.
 */
export function supportContactOnFloor(
  aimed: IAutoMovieVector3 | null,
): boolean {
  return (aimed ?? { x: 0, y: 0, z: 0 }).y <= HUMAN_FOOT_BEARING;
}
