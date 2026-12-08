import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBalance,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import type { IHumanBalanceReadingPlaced } from "../balance-reading/IHumanBalanceReadingPlaced";
import {
  prepareHumanBalanceReadingPlacement,
} from "../balance-reading/prepareHumanBalanceReadingPlacement";
import type { IHumanBalancePoiseSample } from "./IHumanBalancePoiseSample";

/**
 * A member of a posture family and how far its centre lies past the point.
 */
export function prepareHumanBalancePoiseSample(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanBalance.IPoise,
): (ratio: number) => IHumanBalancePoiseSample {
  const place: (
    posture: IAutoMovieMotionHumanPosture,
  ) => IHumanBalanceReadingPlaced = prepareHumanBalanceReadingPlacement(
    context.body,
  );
  return (ratio: number): IHumanBalancePoiseSample => {
    const posture: IAutoMovieMotionHumanPosture = props.posture(ratio);
    const { centre } = place(posture);
    return {
      share: ratio,
      posture,
      distance: AutoMovieEngineVector3.dot(
        AutoMovieEngineVector3.subtract(centre, props.over),
        props.axis,
      ),
    };
  };
}
