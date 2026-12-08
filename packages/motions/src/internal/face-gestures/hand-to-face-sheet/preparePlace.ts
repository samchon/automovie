import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanTarget,
} from "@automovie/interface";

import type { OfContext } from "./OfContext";
import type { OfResult } from "./OfResult";
import { prepareLay } from "./prepareLay";
import { prepareSight } from "./prepareSight";

/**
 * Where the held sheet is read (`prepareLay`).
 *
 * @param context The body.
 * @param side The hand.
 * @returns For the posture so far, whose trunk carries the eyes and the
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
