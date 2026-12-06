import type { IAutoMovieSolidCycle } from "@automovie/interface";

import type { ISolidClipCarriedResult } from "./ISolidClipCarriedResult";

/** Read a rebuilt cycle's exact boundaries; nothing if all are chords. */
export function solidClipCarried(
  segments: (IAutoMovieSolidCycle.IExactSegment | null)[],
): ISolidClipCarriedResult {
  return segments.some(
    (s: IAutoMovieSolidCycle.IExactSegment | null): boolean => s !== null,
  )
    ? { segments }
    : {};
}
