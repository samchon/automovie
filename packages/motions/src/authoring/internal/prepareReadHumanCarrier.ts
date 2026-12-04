import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import { prepareHumanBeneath } from "../../internal/reference-frames/prepareHumanBeneath";

/*
 * The posture an action holds where nothing of its own is read: the carrier's
 * under an overlay, the first motion beneath it, else the entry's.
 */
export function prepareReadHumanCarrier(
  context: IAutoMovieMotionHumanActionContext,
): (t: number) => IAutoMovieMotionHumanPosture {
  const entered: IAutoMovieMotionHumanPosture = context.entry.posture;
  return context.carrier === undefined
    ? (): IAutoMovieMotionHumanPosture => entered
    : prepareHumanBeneath({
        ...context,
        beneath: (context.beneath ?? []).slice(0, 1),
      });
}
