import { AutoMovieEngineMotionGroundFit } from "@automovie/engine";
import type {
  IAutoMovieMotionGround,
  IAutoMovieMotionGroundFit,
  IAutoMovieMotionTrajectory,
  IAutoMovieVector3,
} from "@automovie/interface";

import { refuseVehicleDriveError, type VehicleDriveRefusal } from "../refuseVehicleDrive";

import type { ISupport } from "./ISupport";
import type { VehicleFittedRide } from "./VehicleFittedRide";

/**
 * Probe the fixed support points once and fit them to the surface at each time.
 * A strut uses the ordered residual pass, including heights at earlier contacts.
 */
export function readVehicleFittedRide(
  surface: (t: number) => IAutoMovieMotionGround,
  trajectory: IAutoMovieMotionTrajectory.IPlan,
  contacts: readonly IAutoMovieVector3[],
  result: "placement" | "residuals",
): VehicleFittedRide | VehicleDriveRefusal {
  const fit:
    | ReturnType<typeof AutoMovieEngineMotionGroundFit.prepareFit>
    | ReturnType<typeof AutoMovieEngineMotionGroundFit.preparePlacement> =
    result === "residuals"
      ? AutoMovieEngineMotionGroundFit.prepareFit({ contacts })
      : AutoMovieEngineMotionGroundFit.preparePlacement({ contacts });
  function at(
    state: IAutoMovieMotionTrajectory.IState,
    t: number,
  ): IAutoMovieMotionGroundFit.IResult<ISupport> {
    return fit(state.placement, surface(t));
  }
  const start: number = trajectory.knots[0]!;
  const probe: ReturnType<typeof at> = at(trajectory.at(start), start);
  if (!probe.success)
    return refuseVehicleDriveError({
      axis: "vehicle.samples",
      value: contacts.length,
      feasible: null,
      reason: probe.errors[0]!.reason,
      fix: "give at least three support points not on one line",
    });
  // The probe admitted the points, and a fit depends on nothing else that
  // can fail, so every later read succeeds.
  return (
    state: IAutoMovieMotionTrajectory.IState,
    t: number,
  ): ISupport => {
    const shown: ReturnType<typeof at> = at(state, t);
    if (!shown.success) throw new Error(shown.errors[0]!.reason);
    return shown.data;
  };
}
