import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

import { BEND_LOWER_KNEE } from "./BEND_LOWER_KNEE";
import { BEND_LOWER_ANKLE } from "./BEND_LOWER_ANKLE";
import { BEND_LOWER_HEEL } from "./BEND_LOWER_HEEL";
import type { BendLowerStrategy } from "./BendLowerStrategy";

/*
 * Sagittal movement at full depth with the strategy's shank tilt, metres.
 */
export function bendLowerRetreat(
  body: IAutoMovieMotionHumanBody,
  strategy: BendLowerStrategy,
): number {
  const knee: number = BEND_LOWER_KNEE[strategy];
  const shank: number =
    (Math.min(knee / 2, BEND_LOWER_ANKLE + BEND_LOWER_HEEL[strategy]) * Math.PI) / 180;
  return strategy === "stoop"
    ? 0
    : body.measure.thigh * Math.sin((knee * Math.PI) / 180 - shank) -
        body.measure.shank * Math.sin(shank);
}
