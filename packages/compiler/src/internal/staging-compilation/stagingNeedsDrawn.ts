import type {
  IAutoMovieStaging,
} from "@automovie/interface";

import { drawnBodies } from "./drawnBodies";

/**
 * Determine statically whether a staging inspects drawn-surface clearance offsets
 * (`link.drawn`).
 *
 * Only shared staging clearance (`staging.clearance !== null`) and `meeting`
 * statements with `law.type === "clear"` read `link.drawn`. When neither is
 * present, rig reading may skip scene mesh tessellation (`rigReading.drawn`).
 */
export function stagingNeedsDrawn(staging: IAutoMovieStaging): boolean {
  const drawn = drawnBodies(staging);
  return drawn === null || drawn.size !== 0;
}
