import type { IAutoMovieStagingResult } from "@automovie/interface";

import type { ITimingPieces } from "./ITimingPieces";
import type { ITimingRun } from "./ITimingRun";
import type { ITimingTrack } from "./ITimingTrack";
import { limitedSpans } from "./limitedSpans";
import { stretchPieces } from "./stretchPieces";

/**
 * Every duration of a run from rest to rest: its fastest course at a slower pace.
 *
 * The places stay at the same shares of the time and only the rates change, so what was
 * solved along the way for one duration can be taken over for another one.
 */
export function restRun(run: ITimingRun, tracks: readonly ITimingTrack[]): ITimingRun {
  return {
    ...run,
    draw: (duration: number): IAutoMovieStagingResult<ITimingPieces> => {
      const fast: IAutoMovieStagingResult<ITimingPieces> = run.draw(run.least);
      if (!fast.success || duration <= run.least) return fast;
      const pieces: Pick<ITimingPieces, "times" | "coefficients"> = stretchPieces(fast.value, duration / run.least);
      return { success: true, value: { ...pieces, limited: limitedSpans(pieces, tracks) } };
    },
  };
}
