import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";

import { AutoMovieMotionHumanCarrier } from "../../carrier/AutoMovieMotionHumanCarrier";

/**
 * Push a cart or trolley ahead and stop on its handles.
 */
export function carrierPushCart(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanCarrier.IPushCart>,
): IAutoMovieMotionHumanPrepared {
  return AutoMovieMotionHumanCarrier.push({
    ...context,
    params: { ...context.params, direction: "push" },
  });
}
