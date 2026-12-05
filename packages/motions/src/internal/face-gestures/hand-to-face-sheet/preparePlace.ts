import type { IAutoMovieMotionHumanActionContext, AutoMovieHumanSide, IAutoMovieMotionHumanPosture, IAutoMovieMotionHumanTarget } from "@automovie/interface";

import type { OfContext } from "./OfContext";
import type { OfResult } from "./OfResult";
import { prepareSight } from "./prepareSight";
import { prepareLay } from "./prepareLay";

/**
 * Where the held sheet is read (`prepareLay`).
 * Parameter context: The body.
 * Parameter side: The hand.
 * Returns: For the posture so far, whose trunk carries the eyes and the
 * shoulder, the place.
 */
export function preparePlace(
  context: Pick<IAutoMovieMotionHumanActionContext, OfContext>,
  side: AutoMovieHumanSide,
): (
  posture: IAutoMovieMotionHumanPosture,
) => Pick<IAutoMovieMotionHumanTarget.IPlace, OfResult> {
  const sight: ReturnType<typeof prepareSight> = prepareSight(context, side);
  const lay: ReturnType<typeof prepareLay> = prepareLay(context, side);
  return (
    posture: IAutoMovieMotionHumanPosture,
  ): Pick<IAutoMovieMotionHumanTarget.IPlace, OfResult> =>
    lay(posture, sight(posture));
}
