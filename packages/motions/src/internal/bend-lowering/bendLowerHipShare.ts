import type { IAutoMovieBodyMeasure } from "@automovie/interface";

import { BEND_LOWER_ANKLE } from "./BEND_LOWER_ANKLE";
import type { IBendLowerHipShareBody } from "./IBendLowerHipShareBody";

/**
 * The share of the standing hip height a strategy keeps, from the body's own
 * leg: the knee flexed by the strategy's `KNEE`, split between the shank's
 * forward tilt and the thigh's, half each so the hip stays over the ankle on a
 * thigh and shank of nearly equal length (Winter, Biomechanics and Motor
 * Control of Human Movement, fig. 4.1: 0.245 and 0.246 of stature), the shank's
 * tilt no more than the crouching ankle's `ANKLE` and the heel lift `HEEL`
 * allow.
 *
 * @param body The body, for its ankle height, shank and thigh.
 *
 * @param knee The strategy's knee flexion, degrees.
 *
 * @param heel The strategy's heel lift, degrees.
 *
 * @returns The share, in (0, 1].
 */
export function bendLowerHipShare(
  body: IBendLowerHipShareBody,
  knee: number,
  heel: number,
): number {
  const m: Pick<IAutoMovieBodyMeasure, "ankleHeight" | "shank" | "thigh"> =
    body.measure;
  const shank: number = Math.min(knee / 2, BEND_LOWER_ANKLE + heel);
  const rad: number = Math.PI / 180;
  return (
    (m.ankleHeight +
      m.shank * Math.cos(shank * rad) +
      m.thigh * Math.cos((knee - shank) * rad)) /
    (m.ankleHeight + m.shank + m.thigh)
  );
}
