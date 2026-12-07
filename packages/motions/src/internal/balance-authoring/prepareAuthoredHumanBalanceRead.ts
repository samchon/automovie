import { AutoMovieEngineMath } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanBalanceReadingPlaced } from "../balance-reading/IHumanBalanceReadingPlaced";
import {
  prepareHumanBalanceReadingPlacement,
} from "../balance-reading/prepareHumanBalanceReadingPlacement";
import type { IAuthoredHumanBalanceRead } from "./IAuthoredHumanBalanceRead";

/**
 * A posture's reading.
 */
export function prepareAuthoredHumanBalanceRead(
  context: IAutoMovieMotionHumanActionContext,
): (posture: IAutoMovieMotionHumanPosture) => IAuthoredHumanBalanceRead {
  const place: (
    posture: IAutoMovieMotionHumanPosture,
  ) => IHumanBalanceReadingPlaced = prepareHumanBalanceReadingPlacement(
    context.body,
  );
  const hullOf: (points: readonly IAutoMovieVector3[]) => IAutoMovieVector3[] =
    AutoMovieEngineMath.prepareConvexHull2D();
  return (posture: IAutoMovieMotionHumanPosture): IAuthoredHumanBalanceRead => {
    const placed: IHumanBalanceReadingPlaced = place(posture);
    return { placed, hull: hullOf(placed.base) };
  };
}
