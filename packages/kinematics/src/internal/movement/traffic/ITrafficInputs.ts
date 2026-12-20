import type { ITrafficCrossing } from "./ITrafficCrossing";
import type { ITrafficLane } from "./ITrafficLane";
import type { ITrafficSignal } from "./ITrafficSignal";
import type { ITrafficVehicle } from "./ITrafficVehicle";

export interface ITrafficInputs {
  readonly lanes: readonly ITrafficLane[];
  readonly vehicles: readonly ITrafficVehicle[];
  readonly signals: readonly ITrafficSignal[];
  readonly crossings: readonly ITrafficCrossing[];
  readonly keys: readonly number[];
}
