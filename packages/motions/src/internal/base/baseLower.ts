import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";

import { prepareBaseLower } from "../action-preparation/prepareBaseLower";
import { expectHumanBase } from "../entry-support/expectHumanBase";

/**
 * Lower from standing so a palm reaches a low point, then stand upright.
 */
export function baseLower<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanBase.ILower<Instant>,
): IAutoMovieMotionHumanPreparedPart {
  expectHumanBase(context, "standing");
  return prepareBaseLower(context, props);
}
