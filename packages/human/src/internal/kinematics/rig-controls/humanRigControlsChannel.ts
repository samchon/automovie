import type { AutoMovieHumanPoseDegreeChannel } from "@automovie/interface";

import { humanRigControlsIsChannel } from "./humanRigControlsIsChannel";

/**
 * Admit an exact Human angular pose path from a string. Returns the path in
 * clinical degrees. Use millimetreBounds for the separate jaw distances.
 * Throws for an unregistered angular path.
 */
export function humanRigControlsChannel(
  value: string,
): AutoMovieHumanPoseDegreeChannel {
  if (!humanRigControlsIsChannel(value))
    throw new Error(`Unknown Human degree channel: ${value}`);
  return value;
}
