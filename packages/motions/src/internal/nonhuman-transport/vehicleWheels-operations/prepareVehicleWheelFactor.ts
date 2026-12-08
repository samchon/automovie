import { AutoMovieEngineMotionVehicle } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IVehicleRollGridInput } from "../vehicleRoll";

/**
 * Prepare a body point's path length per metre of the trajectory point's.
 */
export function prepareVehicleWheelFactor(
  rear: number,
  point: IAutoMovieVector3,
): (state: IVehicleRollGridInput) => number {
  const rate: ReturnType<typeof AutoMovieEngineMotionVehicle.prepareRate> =
    AutoMovieEngineMotionVehicle.prepareRate({ rear, position: point });
  return (state: IVehicleRollGridInput): number => {
    const curvature: number = state.reverse
      ? -state.curvature
      : state.curvature;
    const ratio: number = curvature === 0 ? 1 : rate(curvature);
    if (ratio === 1) return 1;
    const angle: number = Math.atan(state.grade);
    const cosine: number = Math.cos(angle);
    const sine: number = Math.sin(angle);
    return Math.sqrt(ratio * ratio * cosine * cosine + sine * sine);
  };
}
