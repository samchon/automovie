import type { IAutoMovieMotionHumanActionContext, IAutoMovieMotionHumanBase, IAutoMovieMotionHumanPreparedPart } from "@automovie/interface";
import { prepareHumanBaseFly } from "../prepared-tracks/prepareHumanBaseFly";

import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";

/**
 * Carry the body through the air along a route, as on a wire.
 */
export function baseFly<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanBase.IFly<Instant>,
): IAutoMovieMotionHumanPreparedPart {
  return prepareHumanBaseFly(context, props, AutoMovieMotionHumanBase.entered(context, props));
}
