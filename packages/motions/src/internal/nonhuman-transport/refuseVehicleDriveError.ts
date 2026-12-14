import type { IAutoMovieErrorRange } from "@automovie/interface";

import type { VehicleDriveRefusal } from "./VehicleDriveRefusal";

/** Return the located vehicle constraint and its repair range. */
export function refuseVehicleDriveError(props: {
  axis: string;
  value: unknown;
  feasible: IAutoMovieErrorRange | null;
  reason: string;
  fix: string;
}): VehicleDriveRefusal {
  const { axis, value, feasible, reason, fix } = props;
  return {
    success: false,
    value: null,
    errors: [
      {
        domain: "constraint",
        kind: feasible === null ? "physics" : "range",
        severity: "error",
        path: `$input.${axis}`,
        value,
        reason,
        expected: fix,
        fix,
        feasible,
      },
    ],
  };
}
