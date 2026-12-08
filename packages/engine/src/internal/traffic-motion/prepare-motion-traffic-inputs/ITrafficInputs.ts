import type { ITrafficCrossing as IPrepareMotionTrafficInputsTrafficCrossing } from "./ITrafficCrossing";
import type { ITrafficLane as IPrepareMotionTrafficInputsTrafficLane } from "./ITrafficLane";
import type { ITrafficSignal as IPrepareMotionTrafficInputsTrafficSignal } from "./ITrafficSignal";
import type { ITrafficVehicle as IPrepareMotionTrafficInputsTrafficVehicle } from "./ITrafficVehicle";

export interface ITrafficInputs {
  readonly lanes: readonly IPrepareMotionTrafficInputsTrafficLane[];
  readonly vehicles: readonly IPrepareMotionTrafficInputsTrafficVehicle[];
  readonly signals: readonly IPrepareMotionTrafficInputsTrafficSignal[];
  readonly crossings: readonly IPrepareMotionTrafficInputsTrafficCrossing[];
  readonly keys: readonly number[];
}
