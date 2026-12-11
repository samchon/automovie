import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanFlight,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepare as prepareHumanFallPrepare } from "../human-reaction/fall/prepare-human-fall/prepare";
import { readHumanValidation } from "../human-refusal-diagnostics/readHumanValidation";
import { prepareHumanBeneath } from "../reference-frames/prepareHumanBeneath";

/**
 * Measure opening and touchdown from the exit, in seconds.
 */
export function flightMeasureFall(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanFlight.IMeasureFall,
): IAutoMovieMotionHumanFlight.IFallMeasure {
  return readHumanValidation(context, () => {
    const origin: IAutoMovieVector3 = (context.beneath?.length ?? 0) === 0
      ? (context.entry.pose.root?.translation ?? context.entry.posture.root)
      : prepareHumanBeneath(context)(0).root;
    return prepareHumanFallPrepare(context, props, origin, 0).measure;
  });
}
