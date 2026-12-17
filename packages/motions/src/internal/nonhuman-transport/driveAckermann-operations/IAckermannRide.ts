import type { IVehicleRide } from "../vehicleRide";
import type { IAckermannLayout } from "./IAckermannLayout";

/** One prepared course with its reusable rig and live surface dependency. */
export interface IAckermannRide<
  Link extends string,
> extends IVehicleRide<Link> {
  readonly layout: IAckermannLayout<Link>;
  readonly fitted: boolean;
}
