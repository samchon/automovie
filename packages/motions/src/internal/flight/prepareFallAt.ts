import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanFlight,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResult,
} from "@automovie/interface";

import { prepare as prepareHumanFallPrepare } from "../human-reaction/fall/prepare-human-fall/prepare";
import { prepareHumanBeneath } from "../reference-frames/prepareHumanBeneath";
import type { IPreparedFallAt } from "./IPreparedFallAt";

/** Bind the exit posture and the drag response at the same second. */
export function prepareFallAt(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanFlight.IMeasureFall,
  start: number,
): IAutoMovieResult<IPreparedFallAt, IAutoMovieMotionError, IPreparedFallAt | null> {
  const entry: IAutoMovieMotionHumanPosture = prepareHumanBeneath(context)(
    start,
  );
  const fall = prepareHumanFallPrepare(context, props, entry.root, start);
  if (!fall.success && fall.value === null) return { ...fall, value: null };
  return { ...fall, value: { entry, path: fall.value! } };
}
