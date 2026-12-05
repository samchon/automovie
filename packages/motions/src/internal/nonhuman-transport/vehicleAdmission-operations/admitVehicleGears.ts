import type {
  IAutoMovieMotionVehicleDriveFailure,
  IAutoMovieVehicle,
} from "@automovie/interface";

/**
 * A chain with no gear, or a tooth count that is not a positive integer.
 */
export function admitVehicleGears(
  chain: IAutoMovieVehicle.IChain,
): IAutoMovieMotionVehicleDriveFailure | null {
  if (chain.gears.length === 0)
    return {
      success: false,
      axis: "vehicle.chain.gears",
      value: 0,
      feasible: { type: "range", minimum: 1, maximum: null, unit: "" },
      reason: "a chain drive has at least one gear",
      fix: "give the chainring and sprocket of each gear the rider may select",
    };
  for (const [i, gear] of chain.gears.entries())
    for (const field of ["chainring", "sprocket"] as const)
      if (!Number.isInteger(gear[field]) || gear[field] <= 0)
        return {
          success: false,
          axis: `vehicle.chain.gears[${i}].${field}`,
          value: gear[field],
          feasible: { type: "range", minimum: 1, maximum: null, unit: "" },
          reason: `a ${field} has a whole positive number of teeth, not ${gear[field]}`,
          fix: "give whole positive tooth counts",
        };
  return null;
}
