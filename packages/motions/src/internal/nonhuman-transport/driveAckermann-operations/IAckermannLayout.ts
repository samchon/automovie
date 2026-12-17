import type { AutoMovieCoreMotionVehicle } from "@automovie/core";

import type { IPreparedVehicleWheels } from "../vehicleWheels";
import type { IAxle } from "./IAxle";
import type { IPedal } from "./IPedal";

/** Rig-dependent inputs to a drive, independent of the road and its clock. */
export interface IAckermannLayout<Link extends string> {
  readonly frames: IPreparedVehicleWheels<Link>["frames"];
  readonly axles: readonly IAxle<Link>[];
  readonly load: ((speed: number) => number) | undefined;
  readonly bicycle: ReturnType<typeof AutoMovieCoreMotionVehicle.prepareAckermann>;
  readonly accelerator: IPedal<Link> | null;
  readonly brake: IPedal<Link> | null;
}
