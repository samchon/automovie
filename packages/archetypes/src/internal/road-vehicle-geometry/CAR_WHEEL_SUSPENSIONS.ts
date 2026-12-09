/**
 * Each road wheel's suspension slider.
 */
export const CAR_WHEEL_SUSPENSIONS: Readonly<
  Record<
    "front-left" | "front-right" | "rear-left" | "rear-right",
    | "frontLeftSuspension"
    | "frontRightSuspension"
    | "rearLeftSuspension"
    | "rearRightSuspension"
  >
> = {
  "front-left": "frontLeftSuspension",
  "front-right": "frontRightSuspension",
  "rear-left": "rearLeftSuspension",
  "rear-right": "rearRightSuspension",
};

/**
 * A wheel's suspension travel each way from rest, metres: bump compressing
 * upward and droop extending downward (`VehicleWheel3D`'s suspension travel,
 * `btRaycastVehicle`'s per-wheel suspension). A coarse passenger-car value.
 */
export const CAR_WHEEL_SUSPENSION: Readonly<{ bump: number; droop: number }> =
  {
    bump: 0.07,
    droop: 0.07,
  };
