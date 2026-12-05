import type { IAutoMovieClip } from "@automovie/interface";

import type { CutBoundary } from "./CutBoundary";
import type { CutBoundaryReader } from "./CutBoundaryReader";
import { prepareCutBoundary } from "./prepareCutBoundary";

/**
 * One edit shares clip admission by source, inclusive samples by source time
 * and the left-limit check by outgoing source time.
 */
export function prepareCutBoundaryLookup(): (
  clips: readonly IAutoMovieClip[],
  time: number,
  outgoing: boolean,
) => CutBoundary {
  const sources: Map<readonly IAutoMovieClip[], CutBoundaryReader> = new Map();
  return (clips, time, outgoing): CutBoundary => {
    let read: CutBoundaryReader | undefined = sources.get(clips);
    if (read === undefined) {
      read = prepareCutBoundary(clips);
      sources.set(clips, read);
    }
    return read(time, outgoing);
  };
}
