import { AutoMovieEngineGravity } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBalance,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IAuthoredHumanBalanceRead } from "./IAuthoredHumanBalanceRead";

/**
 * The centre, omega and extrapolated centre of a reading. The pendulum's
 * length is the centre's height above the support's mean corner height.
 */
export function centreAuthoredHumanBalance(
  reading: IAuthoredHumanBalanceRead,
  velocity: IAutoMovieVector3 | undefined,
): IAutoMovieMotionHumanBalance.ICentred {
  const centre: IAutoMovieVector3 = reading.placed.centre;
  const floor: number =
    reading.hull.reduce(
      (sum: number, point: IAutoMovieVector3): number => sum + point.y,
      0,
    ) / reading.hull.length;
  const omega: number = Math.sqrt(
    AutoMovieEngineGravity.STANDARD / (centre.y - floor),
  );
  return {
    centre,
    omega,
    extrapolated: {
      x: centre.x + (velocity?.x ?? 0) / omega,
      y: centre.y,
      z: centre.z + (velocity?.z ?? 0) / omega,
    },
  };
}
