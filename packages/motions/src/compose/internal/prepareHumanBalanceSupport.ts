import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBalance,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import type { IHumanBalanceReadingPlaced } from "../../internal/balance-reading/IHumanBalanceReadingPlaced";
import { prepareHumanBalanceReadingPlacement } from "../../internal/balance-reading/prepareHumanBalanceReadingPlacement";

/*
 * The engine's whole-body centre of mass of a posture and the support points
 * of its feet (the bearing outline of each, `readHumanFoot`), world metres.
 * Parameter body: The body.
 * Parameter sides: The feet whose outlines bear; both when absent.
 * Returns: The reader of a posture's centre and support points.
 */
export function prepareHumanBalanceSupport(
  body: IAutoMovieMotionHumanBody,
  sides?: readonly AutoMovieHumanSide[],
): (
  posture: IAutoMovieMotionHumanPosture,
) => IAutoMovieMotionHumanBalance.ISupport {
  const place: (
    posture: IAutoMovieMotionHumanPosture,
  ) => IHumanBalanceReadingPlaced = prepareHumanBalanceReadingPlacement(
    body,
    undefined,
    undefined,
    sides,
  );
  return (
    posture: IAutoMovieMotionHumanPosture,
  ): IAutoMovieMotionHumanBalance.ISupport => {
    const placed: IHumanBalanceReadingPlaced = place(posture);
    return {
      centre: placed.centre,
      points: placed.base,
    };
  };
}
