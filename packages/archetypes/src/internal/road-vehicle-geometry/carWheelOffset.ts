import type { ICarBodyLayout } from "./ICarBodyLayout";
import type { ICarWheelStation } from "./ICarWheelStation";

/** Signed distance in metres from the vehicle centre line to the wheel plane. */
export function carWheelOffset(
  d: ICarBodyLayout["d"],
  station: ICarWheelStation,
): number {
  return station.side * (d.width! / 2 - 0.08);
}
