import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieResult,
} from "@automovie/interface";

import { prepareBaseHangingSwingPlan as prepareSwing } from "../suspension-exercise/prepareBaseHangingSwingPlan";
import { placeBaseHangingSwing } from "./placeBaseHangingSwing";

/** Sample the exact elliptic pendulum on the authored window. */
export function prepareBaseHangingSwing<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanBase.ISwing<Instant>,
): IAutoMovieResult<IAutoMovieMotionHumanPreparedPart, IAutoMovieMotionError, null> {
  return placeBaseHangingSwing(context, props, (end) =>
    prepareSwing(context, props, end),
  );
}
