import { AutoMovieCoreMotionVehicle } from "@automovie/core";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IVehicleRollGridInput } from "../vehicleRoll";

/**
 * Prepare signed wheel roll per metre along the vehicle's direction.
 * A fixed rear wheel inside the turn centre rolls opposite the axle centre.
 */
export function prepareVehicleWheelFactor(
  rear: number,
  point: IAutoMovieVector3,
): (state: IVehicleRollGridInput) => number {
  const x: number = point.x;
  const rate: ReturnType<typeof AutoMovieCoreMotionVehicle.prepareRate> =
    point.z === -rear
      ? (curvature: number): number => {
          // The rear axle centre travels sqrt(1 - (rear * curvature)^2)
          // metres per metre. Subtract the yaw contribution at the hub.
          const offset: number = rear * curvature;
          return Math.sqrt((1 - offset) * (1 + offset)) - x * curvature;
        }
      : AutoMovieCoreMotionVehicle.prepareRate({ rear, position: point });
  return (state: IVehicleRollGridInput): number => {
    const curvature: number = state.reverse
      ? -state.curvature
      : state.curvature;
    const ratio: number = curvature === 0 ? 1 : rate(curvature);
    if (ratio === 1) return 1;
    const angle: number = Math.atan(state.grade);
    const cosine: number = Math.cos(angle);
    const sine: number = Math.sin(angle);
    const length: number = Math.sqrt(
      ratio * ratio * cosine * cosine + sine * sine,
    );
    return ratio < 0 ? -length : length;
  };
}
