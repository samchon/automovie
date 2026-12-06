import type { IAutoMovieVehicleTwoWheel } from "@automovie/interface";
import { RADIANS } from "../RADIANS";

/**
 * The ideal (knife-edge) lean whose crown-corrected lean is the vehicle's
 * limit, degrees: the limit itself without a tyre.
 */
export function ideal(vehicle: IAutoMovieVehicleTwoWheel): number {
  const tyre: IAutoMovieVehicleTwoWheel["tyre"] = vehicle.tyre;
  if (tyre === undefined) return vehicle.lean;
  const ratio: number = tyre.crown / (tyre.height - tyre.crown);
  let low: number = 0;
  let high: number = vehicle.lean * RADIANS;
  const goal: number = high;
  for (let step: number = 0; step < 1100; ++step) {
    const middle: number = low + (high - low) / 2;
    if (middle === low || middle === high) break;
    if (middle + Math.asin(ratio * Math.sin(middle)) < goal) low = middle;
    else high = middle;
  }
  return low / RADIANS;
}
