import type { IAutoMovieHumanTrunkNeckSeat, IAutoMovieLoftChain } from "@automovie/interface";

import { STEP } from "./STEP";
import { ringAt } from "./ringAt";

export function lateral(
  neck: IAutoMovieLoftChain,
  y: number,
): IAutoMovieHumanTrunkNeckSeat.ILateral {
  function extreme(h: number): number {
    return Math.max(
      ...ringAt(neck, h).map((p: [number, number, number]): number => p[2]),
    );
  }
  const z0: number = extreme(y);
  const z1: number = extreme(y + STEP);
  const z2: number = extreme(y + 2 * STEP);

  return {
    y,
    z: z0,
    slope: (-3 * z0 + 4 * z1 - z2) / (2 * STEP),
    curvature: (z0 - 2 * z1 + z2) / (STEP * STEP),
  };
}
