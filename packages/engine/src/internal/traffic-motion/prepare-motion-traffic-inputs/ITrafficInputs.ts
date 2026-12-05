import type { ITrafficLane as IPrepareMotionTrafficInputsTrafficLane } from "./ITrafficLane";
import type { ITrafficVehicle as IPrepareMotionTrafficInputsTrafficVehicle } from "./ITrafficVehicle";
import type { ITrafficSignal as IPrepareMotionTrafficInputsTrafficSignal } from "./ITrafficSignal";
import type { ITrafficCrossing as IPrepareMotionTrafficInputsTrafficCrossing } from "./ITrafficCrossing";

export interface ITrafficInputs {
  readonly lanes: readonly IPrepareMotionTrafficInputsTrafficLane[];
  readonly vehicles: readonly IPrepareMotionTrafficInputsTrafficVehicle[];
  readonly signals: readonly IPrepareMotionTrafficInputsTrafficSignal[];
  readonly crossings: readonly IPrepareMotionTrafficInputsTrafficCrossing[];
  readonly keys: readonly number[];
}
