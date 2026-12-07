import type { IAutoMovieSwivelArcs } from "@automovie/interface";

import { DEG2RAD } from "../../rotation/quaternion";
import { combinedSinusoids } from "../../swivel-arcs/combinedSinusoids";
import { scaledSinusoid } from "../../swivel-arcs/scaledSinusoid";
import type { IOuterBounds } from "./IOuterBounds";
import type { IOuterSwivelRead } from "./IOuterSwivelRead";

/**
 * Prepare the sinusoids positive past an outer angle's interval ends.
 *
 * The interval is rest-relative. The angle δ = atan2(y, x) reads `turn · δ`,
 * or a half turn more in the alternate chart, where the vector is negated.
 */
export function prepareOuterBounds(
  lo: number,
  hi: number,
  alternate: boolean,
  turn: 1 | -1,
): IOuterBounds {
  if (hi - lo > 180) return (): [] => [];
  const ends: number[] = [lo * turn, hi * turn];
  const alpha: number = Math.min(...ends) * DEG2RAD;
  const beta: number = Math.max(...ends) * DEG2RAD;
  const sign: number = alternate ? -1 : 1;
  const cosBeta: number = Math.cos(beta);
  const sinBeta: number = -Math.sin(beta);
  const sinAlpha: number = Math.sin(alpha);
  const cosAlpha: number = -Math.cos(alpha);
  return ({
    x,
    y,
  }: IOuterSwivelRead): IAutoMovieSwivelArcs.ISinusoid[] => [
    scaledSinusoid(
      combinedSinusoids(y, cosBeta, x, sinBeta),
      sign,
    ),
    scaledSinusoid(
      combinedSinusoids(x, sinAlpha, y, cosAlpha),
      sign,
    ),
  ];
}
