import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanFlight,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import { prepare as prepareHumanFallPrepare } from "../human-reaction/fall/prepare-human-fall/prepare";
import { prepareHumanBeneath } from "../reference-frames/prepareHumanBeneath";
import type { IPreparedFallAt } from "./IPreparedFallAt";

/** Bind the exit posture and the drag response at the same second. */
export function prepareFallAt(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanFlight.IMeasureFall,
  start: number,
): IPreparedFallAt {
  const entry: IAutoMovieMotionHumanPosture = prepareHumanBeneath(context)(
    start,
  );
  return {
    entry,
    path: prepareHumanFallPrepare(context, props, entry.root, start),
  };
}
