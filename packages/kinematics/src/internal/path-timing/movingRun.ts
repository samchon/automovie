import type { IAutoMovieStagingResult } from "@automovie/interface";

import type { ITimingPieces } from "./ITimingPieces";
import type { ITimingRun } from "./ITimingRun";
import type { ITimingStretch } from "./ITimingStretch";
import type { ITimingTrack } from "./ITimingTrack";
import { loosePieces } from "./loosePieces";

/**
 * Every duration of a run with a speed at an end. Outside of what its limits allow it is
 * drawn without them, because another scale of time would change the speeds at the ends.
 */
export function movingRun(
  run: ITimingRun,
  tracks: readonly ITimingTrack[],
  stretch: ITimingStretch,
): ITimingRun {
  return {
    ...run,
    draw: (
      duration: number,
    ): IAutoMovieStagingResult<ITimingPieces, ITimingPieces | null> =>
      duration < run.least || (run.most !== null && duration > run.most)
        ? { success: true, value: loosePieces(tracks, stretch, duration) }
        : run.draw(duration),
  };
}
