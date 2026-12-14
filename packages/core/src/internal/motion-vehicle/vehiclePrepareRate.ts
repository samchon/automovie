import type { IAutoMovieMotionVehicle } from "@automovie/interface";

/**
 * The ratio of a wheel's path length to the trajectory point's, on a curve: the
 * factor its spin and its tyre's distance take.
 */
export function vehiclePrepareRate(rear: (Omit<IAutoMovieMotionVehicle.IWheel, "curvature">)["rear"], position: (Omit<IAutoMovieMotionVehicle.IWheel, "curvature">)["position"]): (
  curvature: number,
) => number {
  const along: number = position.z + rear;
  return (curvature: number): number => {
    const offset: number = rear * curvature;
    const adjacent: number = Math.sqrt((1 - offset) * (1 + offset));
    return Math.hypot(position.x * curvature - adjacent, along * curvature);
  };
}
