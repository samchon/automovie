import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import { prepareHumanBeneath } from "./prepareHumanBeneath";

/*
 * The posture an action holds where nothing of its own is read: the carrier's
 * under an overlay, the first motion beneath it, else the entry's.
 */
export function readHumanCarrier(
  context: IAutoMovieMotionHumanActionContext,
  seconds: number,
): IAutoMovieMotionHumanPosture {
  return context.carrier === undefined
    ? context.entry.posture
    : prepareHumanBeneath({
        ...context,
        beneath: (context.beneath ?? []).slice(0, 1),
      })(seconds);
}
