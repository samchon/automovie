import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanFlight,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepare as prepareHumanFallPrepare } from "../human-reaction/fall/prepare-human-fall/prepare";
import { prepareHumanBeneath } from "../reference-frames/prepareHumanBeneath";

/**
 * Measure opening and touchdown from the exit, in seconds.
 */
export function flightMeasureFall(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanFlight.IMeasureFall,
): IAutoMovieMotionHumanFlight.IFallMeasure {
  try {
    const origin: IAutoMovieVector3 = (context.beneath?.length ?? 0) === 0
      ? (context.entry.pose.root?.translation ?? context.entry.posture.root)
      : prepareHumanBeneath(context)(0).root;
    return prepareHumanFallPrepare(context, props, origin, 0).measure;
  } catch (error) {
    if (!(error instanceof AutoMovieMotionHumanRefusal)) throw error;
    const { kind, axis, value, feasible, reason, fix } = error;
    return { success: false, kind, axis, value, feasible, reason, fix };
  }
}
