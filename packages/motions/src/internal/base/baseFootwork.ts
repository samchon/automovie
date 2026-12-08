import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";

import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { prepareHumanFootwork } from "../prepared-tracks/prepareHumanFootwork";

/**
 * Step the feet onto declared footfalls, in place or along a short trajectory.
 */
export function baseFootwork<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanBase.IFootwork<Instant>,
): IAutoMovieMotionHumanPreparedPart {
  return prepareHumanFootwork(
    context,
    props,
    AutoMovieMotionHumanBase.entered(context, props),
  );
}
