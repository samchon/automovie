import type { IAutoMovieQuaternion } from "@automovie/interface";

import { GAMMA } from "./GAMMA";
import type { IScore } from "./IScore";

/*
 * The absolute dot and its roundoff radius; four least-subnormal units cover
 * gradual-underflow product errors.
 */
export function normalizedScore(
  normalizedX: number,
  normalizedY: number,
  normalizedZ: number,
  normalizedW: number,
  local: IAutoMovieQuaternion,
): IScore {
  const x: number = local.x * normalizedX;
  const y: number = local.y * normalizedY;
  const z: number = local.z * normalizedZ;
  const w: number = local.w * normalizedW;
  let value: number = 0;
  value += x;
  value += y;
  value += z;
  value += w;
  let magnitude: number = 0;
  magnitude += Math.abs(x);
  magnitude += Math.abs(y);
  magnitude += Math.abs(z);
  magnitude += Math.abs(w);
  return {
    value: Math.abs(value),
    error: (GAMMA * magnitude) / (1 - GAMMA) + 4 * Number.MIN_VALUE,
  };
}
