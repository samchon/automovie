import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";

import { expectHumanBase } from "../entry-support/expectHumanBase";
import { prepareBaseGlide } from "../surface-glide/prepareBaseGlide";

/**
 * Glide on moving deck sites or along a path on worn runners.
 */
export function baseGlide<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanBase.IGlide<Instant>,
): IAutoMovieMotionHumanPreparedPart {
  expectHumanBase(context, "standing");
  return prepareBaseGlide(context, props);
}
