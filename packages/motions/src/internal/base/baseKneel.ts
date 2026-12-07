import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";

import { prepareHeldBase } from "../entry-support/prepareHeldBase";

/**
 * Stay kneeling for the whole act, exactly as the body knelt.
 */
export function baseKneel(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanBase.IProps<string>,
): IAutoMovieMotionHumanPreparedPart {
  return prepareHeldBase(context, props, "kneeling");
}
