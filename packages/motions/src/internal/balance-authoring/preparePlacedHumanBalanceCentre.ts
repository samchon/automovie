import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanBalanceReadingPlaced } from "../balance-reading/IHumanBalanceReadingPlaced";
import {
  prepareHumanBalanceReadingPlacement,
} from "../balance-reading/prepareHumanBalanceReadingPlacement";

/**
 * The centre and the bearing points of a posture, as the margin reads them.
 */
export function preparePlacedHumanBalanceCentre(
  context: IAutoMovieMotionHumanActionContext,
): (
  posture: IAutoMovieMotionHumanPosture,
) => [IAutoMovieVector3, IAutoMovieVector3[]] {
  const place: (
    posture: IAutoMovieMotionHumanPosture,
  ) => IHumanBalanceReadingPlaced = prepareHumanBalanceReadingPlacement(
    context.body,
  );
  return (
    posture: IAutoMovieMotionHumanPosture,
  ): [IAutoMovieVector3, IAutoMovieVector3[]] => {
    const placed: IHumanBalanceReadingPlaced = place(posture);
    return [placed.centre, placed.base];
  };
}
