import type { IAutoMovieSolidCycle } from "../../geometry/solid/IAutoMovieSolidCycle";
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
