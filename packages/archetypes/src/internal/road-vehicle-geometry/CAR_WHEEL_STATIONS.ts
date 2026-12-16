import type { ICarWheelStation } from "./ICarWheelStation";

/** Road wheels in part and contact declaration order. */
export const CAR_WHEEL_STATIONS: readonly ICarWheelStation[] = [
  { name: "front-left", side: 1, steer: "frontLeftWheel" },
  { name: "front-right", side: -1, steer: "frontRightWheel" },
  { name: "rear-left", side: 1, steer: null },
  { name: "rear-right", side: -1, steer: null },
];
