import type { AutoMovieHumanPoseDegreeChannel } from "@automovie/interface";

import { HUMAN_RIG_CONTROLS_ANGLES } from "./HUMAN_RIG_CONTROLS_ANGLES";

/**
 * Check whether a string names a registered angular Human pose path. The type
 * guard returns false for a jaw distance path or an unknown spelling.
 */
export function humanRigControlsIsChannel(
  value: string,
): value is AutoMovieHumanPoseDegreeChannel {
  return HUMAN_RIG_CONTROLS_ANGLES.has(value);
}
