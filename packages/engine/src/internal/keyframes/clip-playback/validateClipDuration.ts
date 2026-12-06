import type { IAutoMovieClipShapeFault } from "@automovie/interface";

import { clipDurationFault } from "../../motion-validation/clipDurationFault";

/**
 * The clip's own duration. Duration comes from the shared contract
 * (clipDurationFault), so the artifact gate that exists to spare a
 * consumer this throw refuses exactly what would reach it (#1353).
 */
export function validateClipDuration(duration: number): void {
  const fault: IAutoMovieClipShapeFault | null = clipDurationFault(duration);
  if (fault !== null) throw new Error(`sampleClip clip ${fault.message}`);
}
