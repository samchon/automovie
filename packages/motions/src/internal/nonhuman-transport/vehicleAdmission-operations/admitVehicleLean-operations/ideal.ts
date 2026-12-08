import { AutoMovieEngineMath } from "@automovie/engine";
import type { IAutoMovieVehicleTwoWheel } from "@automovie/interface";

import { RADIANS } from "../../../angle-units/RADIANS";

/**
 * The ideal (knife-edge) lean whose crown-corrected lean is the vehicle's
 * limit, degrees: the limit itself without a tyre.
 */
export function ideal(vehicle: IAutoMovieVehicleTwoWheel): number {
  const tyre: IAutoMovieVehicleTwoWheel["tyre"] = vehicle.tyre;
  if (tyre === undefined) return vehicle.lean;
  const ratio: number = tyre.crown / (tyre.height - tyre.crown);
  const goal: number = vehicle.lean * RADIANS;
  // The crowned lean rises with the ideal one, so the engine's bisection to
  // adjacent doubles finds the one boundary below the limit.
  const lean: number = AutoMovieEngineMath.bracketedBisection(
    (ideal: number): boolean =>
      ideal + Math.asin(ratio * Math.sin(ideal)) < goal,
    0,
    goal,
    Number.MIN_VALUE,
    "lower",
  );
  return lean / RADIANS;
}
