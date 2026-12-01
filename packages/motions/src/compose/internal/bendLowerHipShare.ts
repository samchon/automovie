import type { IAutoMovieBodyMeasure } from "@automovie/interface";

import { BEND_LOWER_KNEE } from "./BEND_LOWER_KNEE";
import { BEND_LOWER_ANKLE } from "./BEND_LOWER_ANKLE";
import { BEND_LOWER_HEEL } from "./BEND_LOWER_HEEL";
import type { IBendLowerHipShareBody } from "./IBendLowerHipShareBody";
import type { BendLowerStrategy } from "./BendLowerStrategy";

/*
 * The share of the standing hip height a strategy keeps, from the body's own
 * leg: the knee flexed by the strategy's `KNEE`, split between the shank's
 * forward tilt and the thigh's, half each so the hip stays over the ankle on
 * a thigh and shank of nearly equal length (Winter, Biomechanics and Motor
 * Control of Human Movement, fig. 4.1: 0.245 and 0.246 of stature), the
 * shank's tilt no more than the crouching ankle's `ANKLE` and the heel lift
 * `HEEL` allow.
 * Parameter body: The body, for its ankle height, shank and thigh.
 * Parameter strategy: The strategy.
 * Returns: The share, in (0, 1].
 */
export function bendLowerHipShare(body: IBendLowerHipShareBody, strategy: BendLowerStrategy): number {
  const m: Pick<IAutoMovieBodyMeasure, "ankleHeight" | "shank" | "thigh"> =
    body.measure;
  const knee: number = BEND_LOWER_KNEE[strategy];
  const shank: number = Math.min(knee / 2, BEND_LOWER_ANKLE + BEND_LOWER_HEEL[strategy]);
  const rad: number = Math.PI / 180;
  return (
    (m.ankleHeight +
      m.shank * Math.cos(shank * rad) +
      m.thigh * Math.cos((knee - shank) * rad)) /
    (m.ankleHeight + m.shank + m.thigh)
  );
}
